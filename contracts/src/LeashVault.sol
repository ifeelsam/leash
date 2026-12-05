// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {ISwapAdapter} from "./adapters/ISwapAdapter.sol";

/// @notice Holds an agent's funds. The agent key can only propose swaps through allowed adapters;
/// the vault, not the agent, enforces limits. One vault per agent per chain (EIP-1167 clone).
/// Spend limits are tracked in `tokenIn` units. ERC-20 only (Tachi has no native value in contracts).
contract LeashVault is ReentrancyGuard {
    using SafeERC20 for IERC20;

    // ───────────── types ─────────────
    struct Limits {
        uint256 maxPerTx;
        uint256 dailyCap;
        uint256 approvalThreshold;
        bool allowed;
    }

    struct Action {
        address adapter;
        address tokenIn;
        address tokenOut;
        uint256 amountIn;
        uint256 minOut;
        bytes32 decisionHash;
    }

    enum Status {
        Executed,
        Queued,
        Rejected
    }

    enum Reason {
        Paused,
        AdapterNotAllowed,
        TokenNotAllowed,
        ZeroAmount,
        OverMaxPerTx,
        OverDailyCap,
        Cooldown,
        Slippage
    }

    enum PendingState {
        None,
        Open,
        Approved,
        Denied
    }

    struct Pending {
        Action action;
        uint64 createdAt;
        PendingState state;
    }

    struct PolicySummary {
        address owner;
        address agent;
        bool paused;
        uint16 maxSlippageBps;
        uint32 cooldownSec;
        uint32 pendingTtlSec;
        uint256 lastActionAt;
        uint256 nextId;
        address[] tokens;
        Limits[] limits;
        uint256[] remainingToday;
        address[] adapters;
        bool[] adapterAllowed;
    }

    // ───────────── state ─────────────
    address public owner;
    address public agent;
    bool public paused;
    uint16 public maxSlippageBps;
    uint32 public cooldownSec;
    /// @dev 0 = pending actions never expire
    uint32 public pendingTtlSec;
    uint256 public lastActionAt;
    uint256 public nextId;
    bool private _initialized;

    mapping(address token => Limits) private _limits;
    address[] private _tokenList;
    mapping(address adapter => bool) public allowedAdapters;
    address[] private _adapterList;
    mapping(address token => mapping(uint256 day => uint256)) public spent;
    mapping(uint256 id => Pending) private _pending;

    // ───────────── events ─────────────
    event ActionExecuted(
        bytes32 indexed decisionHash,
        address indexed adapter,
        address tokenIn,
        address tokenOut,
        uint256 amountIn,
        uint256 amountOut
    );
    event ActionQueued(
        bytes32 indexed decisionHash, uint256 indexed id, address tokenIn, address tokenOut, uint256 amountIn
    );
    event ActionRejected(bytes32 indexed decisionHash, Reason reason);
    event ActionApproved(uint256 indexed id, bytes32 indexed decisionHash);
    event ActionDenied(uint256 indexed id, bytes32 indexed decisionHash);
    event LimitsSet(address indexed token, Limits limits);
    event AdapterSet(address indexed adapter, bool allowed);
    event SettingsSet(uint16 maxSlippageBps, uint32 cooldownSec, uint32 pendingTtlSec);
    event AgentSet(address indexed agent);
    event PausedSet(bool paused);
    event Withdrawn(address indexed token, address indexed to, uint256 amount);

    // ───────────── errors ─────────────
    error NotOwner();
    error NotAgent();
    error AlreadyInitialized();
    error LengthMismatch();
    error NotPending();
    error Expired();
    error CheckFailed(Reason reason);
    error InsufficientOutput();
    error OverSpent();
    error BadSlippage();

    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner();
        _;
    }

    modifier onlyAgent() {
        if (msg.sender != agent) revert NotAgent();
        _;
    }

    constructor() {
        _initialized = true; // lock the implementation
    }

    function initialize(
        address owner_,
        address agent_,
        address[] calldata tokens,
        Limits[] calldata limits,
        address[] calldata adapters,
        uint16 maxSlippageBps_,
        uint32 cooldownSec_,
        uint32 pendingTtlSec_
    ) external {
        if (_initialized) revert AlreadyInitialized();
        _initialized = true;
        if (tokens.length != limits.length) revert LengthMismatch();
        owner = owner_;
        agent = agent_;
        for (uint256 i; i < tokens.length; ++i) _setLimits(tokens[i], limits[i]);
        for (uint256 i; i < adapters.length; ++i) _setAdapter(adapters[i], true);
        _setSettings(maxSlippageBps_, cooldownSec_, pendingTtlSec_);
        emit AgentSet(agent_);
    }

    // ───────────── agent ─────────────

    /// @notice Agent proposes a swap. Rule violations do NOT revert: they emit ActionRejected and move no funds.
    function propose(Action calldata a) external onlyAgent nonReentrant returns (Status status, uint256 id) {
        (bool ok, Reason r) = _check(a, false);
        if (!ok) {
            emit ActionRejected(a.decisionHash, r);
            return (Status.Rejected, 0);
        }

        uint256 day = block.timestamp / 1 days;
        lastActionAt = block.timestamp;
        spent[a.tokenIn][day] += a.amountIn; // reserve (queued) or spend (executed)

        if (a.amountIn > _limits[a.tokenIn].approvalThreshold) {
            id = nextId++;
            _pending[id] = Pending(a, uint64(block.timestamp), PendingState.Open);
            emit ActionQueued(a.decisionHash, id, a.tokenIn, a.tokenOut, a.amountIn);
            return (Status.Queued, id);
        }

        _execute(a);
        return (Status.Executed, 0);
    }

    // ───────────── owner ─────────────

    /// @notice Re-checks paused/adapter/tokens/maxPerTx/slippage, then executes. Daily cap and cooldown are not
    /// re-checked: the amount was reserved against the cap when queued, and the queue time counted as the action time.
    function approve(uint256 id) external onlyOwner nonReentrant {
        Pending storage p = _pending[id];
        if (p.state != PendingState.Open) revert NotPending();
        if (pendingTtlSec != 0 && block.timestamp > uint256(p.createdAt) + pendingTtlSec) revert Expired();
        (bool ok, Reason r) = _check(p.action, true);
        if (!ok) revert CheckFailed(r);
        p.state = PendingState.Approved;
        emit ActionApproved(id, p.action.decisionHash);
        _execute(p.action);
    }

    function deny(uint256 id) external onlyOwner {
        Pending storage p = _pending[id];
        if (p.state != PendingState.Open) revert NotPending();
        p.state = PendingState.Denied;
        spent[p.action.tokenIn][p.createdAt / 1 days] -= p.action.amountIn; // release reservation
        emit ActionDenied(id, p.action.decisionHash);
    }

    function setLimits(address token, Limits calldata l) external onlyOwner {
        _setLimits(token, l);
    }

    function setAdapter(address adapter, bool allowed) external onlyOwner {
        _setAdapter(adapter, allowed);
    }

    function setSlippage(uint16 bps) external onlyOwner {
        _setSettings(bps, cooldownSec, pendingTtlSec);
    }

    function setCooldown(uint32 sec) external onlyOwner {
        _setSettings(maxSlippageBps, sec, pendingTtlSec);
    }

    function setPendingTtl(uint32 sec) external onlyOwner {
        _setSettings(maxSlippageBps, cooldownSec, sec);
    }

    function setAgent(address agent_) external onlyOwner {
        agent = agent_;
        emit AgentSet(agent_);
    }

    function pause() external onlyOwner {
        paused = true;
        emit PausedSet(true);
    }

    function unpause() external onlyOwner {
        paused = false;
        emit PausedSet(false);
    }

    function withdraw(address token, address to, uint256 amount) external onlyOwner nonReentrant {
        IERC20(token).safeTransfer(to, amount);
        emit Withdrawn(token, to, amount);
    }

    // ───────────── views ─────────────

    function getLimits(address token) external view returns (Limits memory) {
        return _limits[token];
    }

    function remainingToday(address token) public view returns (uint256) {
        uint256 cap = _limits[token].dailyCap;
        uint256 s = spent[token][block.timestamp / 1 days];
        return s >= cap ? 0 : cap - s;
    }

    function pending(uint256 id) external view returns (Pending memory) {
        return _pending[id];
    }

    function policySummary() external view returns (PolicySummary memory s) {
        s.owner = owner;
        s.agent = agent;
        s.paused = paused;
        s.maxSlippageBps = maxSlippageBps;
        s.cooldownSec = cooldownSec;
        s.pendingTtlSec = pendingTtlSec;
        s.lastActionAt = lastActionAt;
        s.nextId = nextId;
        uint256 n = _tokenList.length;
        s.tokens = _tokenList;
        s.limits = new Limits[](n);
        s.remainingToday = new uint256[](n);
        for (uint256 i; i < n; ++i) {
            s.limits[i] = _limits[_tokenList[i]];
            s.remainingToday[i] = remainingToday(_tokenList[i]);
        }
        uint256 m = _adapterList.length;
        s.adapters = _adapterList;
        s.adapterAllowed = new bool[](m);
        for (uint256 i; i < m; ++i) s.adapterAllowed[i] = allowedAdapters[_adapterList[i]];
    }

    // ───────────── internals ─────────────

    /// @dev Checks in spec order; first failure wins. `approval` skips daily cap + cooldown (see approve()).
    function _check(Action memory a, bool approval) internal view returns (bool, Reason) {
        if (paused) return (false, Reason.Paused);
        if (!allowedAdapters[a.adapter]) return (false, Reason.AdapterNotAllowed);
        if (a.tokenIn == a.tokenOut || !_limits[a.tokenIn].allowed || !_limits[a.tokenOut].allowed) {
            return (false, Reason.TokenNotAllowed);
        }
        Limits storage l = _limits[a.tokenIn];
        if (a.amountIn == 0) return (false, Reason.ZeroAmount);
        if (a.amountIn > l.maxPerTx) return (false, Reason.OverMaxPerTx);
        if (!approval) {
            if (spent[a.tokenIn][block.timestamp / 1 days] + a.amountIn > l.dailyCap) {
                return (false, Reason.OverDailyCap);
            }
            if (block.timestamp < lastActionAt + cooldownSec) return (false, Reason.Cooldown);
        }
        try ISwapAdapter(a.adapter).quote(a.tokenIn, a.tokenOut, a.amountIn) returns (uint256 q) {
            if (a.minOut < (q * (10_000 - maxSlippageBps)) / 10_000) return (false, Reason.Slippage);
        } catch {
            return (false, Reason.Slippage);
        }
        return (true, Reason.Paused);
    }

    /// @dev Exact-amount approval, reset to 0 after. Balances are measured, the adapter's return value is not trusted.
    function _execute(Action memory a) internal {
        IERC20 tIn = IERC20(a.tokenIn);
        IERC20 tOut = IERC20(a.tokenOut);
        uint256 inBefore = tIn.balanceOf(address(this));
        uint256 outBefore = tOut.balanceOf(address(this));

        tIn.forceApprove(a.adapter, a.amountIn);
        ISwapAdapter(a.adapter).swap(a.tokenIn, a.tokenOut, a.amountIn, a.minOut, address(this));
        tIn.forceApprove(a.adapter, 0);

        if (inBefore - tIn.balanceOf(address(this)) > a.amountIn) revert OverSpent();
        uint256 got = tOut.balanceOf(address(this)) - outBefore;
        if (got < a.minOut) revert InsufficientOutput();

        emit ActionExecuted(a.decisionHash, a.adapter, a.tokenIn, a.tokenOut, a.amountIn, got);
    }

    function _setLimits(address token, Limits memory l) internal {
        if (!_inList(_tokenList, token)) _tokenList.push(token);
        _limits[token] = l;
        emit LimitsSet(token, l);
    }

    function _setAdapter(address adapter, bool allowed) internal {
        if (!_inList(_adapterList, adapter)) _adapterList.push(adapter);
        allowedAdapters[adapter] = allowed;
        emit AdapterSet(adapter, allowed);
    }

    function _setSettings(uint16 bps, uint32 cooldown, uint32 ttl) internal {
        if (bps > 10_000) revert BadSlippage();
        maxSlippageBps = bps;
        cooldownSec = cooldown;
        pendingTtlSec = ttl;
        emit SettingsSet(bps, cooldown, ttl);
    }

    // ponytail: linear scan, lists are tiny (a handful of tokens/adapters)
    function _inList(address[] storage list, address x) internal view returns (bool) {
        for (uint256 i; i < list.length; ++i) {
            if (list[i] == x) return true;
        }
        return false;
    }
}
