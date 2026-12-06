// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {ISwapAdapter} from "./adapters/ISwapAdapter.sol";
import {Action, Reason} from "./LeashTypes.sol";
import {LeashPolicy} from "./LeashPolicy.sol";

/// @notice Holds an agent's funds. The agent key can only propose swaps through adapters the policy allows;
/// the policy contract (not the agent, not the LLM) enforces every limit. One vault + one policy per agent per chain.
/// ERC-20 only (Tachi has no native value in contracts).
contract LeashVault is ReentrancyGuard {
    enum Status {
        Executed,
        Queued,
        Rejected
    }

    enum PendingState {
        None,
        Open,
        Approved,
        Denied
    }

    /// @dev Only a hash of the action is stored; approve()/deny() take the Action again (read it from ActionQueued).
    struct Pending {
        bytes32 actionHash;
        uint64 createdAt;
        PendingState state;
    }

    address public owner;
    address public agent;
    LeashPolicy public policy;
    uint256 public nextId;
    bool private _initialized;
    mapping(uint256 id => Pending) private _pending;

    event ActionExecuted(
        bytes32 indexed decisionHash,
        address indexed adapter,
        address tokenIn,
        address tokenOut,
        uint256 amountIn,
        uint256 amountOut
    );
    event ActionQueued(bytes32 indexed decisionHash, uint256 indexed id, Action action);
    event ActionRejected(bytes32 indexed decisionHash, Reason reason);
    event ActionApproved(uint256 indexed id, bytes32 indexed decisionHash);
    event ActionDenied(uint256 indexed id, bytes32 indexed decisionHash);
    event AgentSet(address indexed agent);
    event Withdrawn(address indexed token, address indexed to, uint256 amount);

    error NotOwner();
    error NotAgent();
    error AlreadyInitialized();
    error NotPending();
    error Expired();
    error CheckFailed(Reason reason);
    error InsufficientOutput();
    error OverSpent();
    error TokenCallFailed();

    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner();
        _;
    }

    constructor() {
        _initialized = true; // lock the implementation
    }

    function initialize(address owner_, address agent_, LeashPolicy policy_) external {
        if (_initialized) revert AlreadyInitialized();
        _initialized = true;
        owner = owner_;
        agent = agent_;
        policy = policy_;
    }

    /// @notice Agent proposes a swap. Rule violations do NOT revert: they emit ActionRejected and move no funds.
    function propose(Action calldata a) external nonReentrant returns (Status, uint256 id) {
        if (msg.sender != agent) revert NotAgent();
        (bool ok, Reason r, bool needsApproval) = policy.reserve(a);
        if (!ok) {
            emit ActionRejected(a.decisionHash, r);
            return (Status.Rejected, 0);
        }
        if (needsApproval) {
            id = nextId++;
            _pending[id] = Pending(keccak256(abi.encode(a)), uint64(block.timestamp), PendingState.Open);
            emit ActionQueued(a.decisionHash, id, a);
            return (Status.Queued, id);
        }
        _execute(a);
        return (Status.Executed, 0);
    }

    /// @notice Re-checks paused/adapter/tokens/maxPerTx/slippage (see LeashPolicy.checkApproval), then executes.
    /// @param a the queued action, exactly as emitted in ActionQueued
    function approve(uint256 id, Action calldata a) external onlyOwner nonReentrant {
        Pending storage p = _open(id, a);
        uint32 ttl = policy.pendingTtlSec();
        if (ttl != 0 && block.timestamp > uint256(p.createdAt) + ttl) revert Expired();
        (bool ok, Reason r) = policy.checkApproval(a);
        if (!ok) revert CheckFailed(r);
        p.state = PendingState.Approved;
        emit ActionApproved(id, a.decisionHash);
        _execute(a);
    }

    function deny(uint256 id, Action calldata a) external onlyOwner {
        Pending storage p = _open(id, a);
        p.state = PendingState.Denied;
        policy.release(a.tokenIn, p.createdAt / 1 days, a.amountIn);
        emit ActionDenied(id, a.decisionHash);
    }

    function _open(uint256 id, Action calldata a) internal view returns (Pending storage p) {
        p = _pending[id];
        if (p.state != PendingState.Open || p.actionHash != keccak256(abi.encode(a))) revert NotPending();
    }

    function setAgent(address agent_) external onlyOwner {
        agent = agent_;
        emit AgentSet(agent_);
    }

    function withdraw(address token, address to, uint256 amount) external onlyOwner nonReentrant {
        _call(token, abi.encodeCall(IERC20.transfer, (to, amount)));
        emit Withdrawn(token, to, amount);
    }

    function pending(uint256 id) external view returns (Pending memory) {
        return _pending[id];
    }

    /// @dev Exact-amount approval, reset to 0 after. Balances are measured, the adapter's return value is not trusted.
    function _execute(Action calldata a) internal {
        IERC20 tIn = IERC20(a.tokenIn);
        IERC20 tOut = IERC20(a.tokenOut);
        uint256 inBefore = tIn.balanceOf(address(this));
        uint256 outBefore = tOut.balanceOf(address(this));

        _approve(a.tokenIn, a.adapter, a.amountIn);
        ISwapAdapter(a.adapter).swap(a.tokenIn, a.tokenOut, a.amountIn, a.minOut, address(this));
        _approve(a.tokenIn, a.adapter, 0);

        if (inBefore - tIn.balanceOf(address(this)) > a.amountIn) revert OverSpent();
        uint256 got = tOut.balanceOf(address(this)) - outBefore;
        if (got < a.minOut) revert InsufficientOutput();

        emit ActionExecuted(a.decisionHash, a.adapter, a.tokenIn, a.tokenOut, a.amountIn, got);
    }

    function _approve(address token, address spender, uint256 amount) internal {
        _call(token, abi.encodeCall(IERC20.approve, (spender, amount)));
    }

    /// @dev ERC-20 call that reverts on failure or a false return value (tokens may return nothing).
    function _call(address token, bytes memory data) internal {
        (bool ok, bytes memory ret) = token.call(data);
        if (!ok || (ret.length != 0 && !abi.decode(ret, (bool)))) revert TokenCallFailed();
    }
}
