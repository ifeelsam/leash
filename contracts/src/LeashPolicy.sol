// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ISwapAdapter} from "./adapters/ISwapAdapter.sol";
import {Action, Limits, Reason} from "./LeashTypes.sol";

/// @notice Rules for one vault: limits, allowed adapters, spend tracking, pause. Split from LeashVault so each
/// contract fits Tachi's 1M gas/tx deploy cap (~4KB runtime). Only the paired vault can reserve or release spend;
/// only the owner can change rules. Spend is tracked in `tokenIn` units per UTC day.
contract LeashPolicy {
    address public owner;
    address public vault;
    bool public paused;
    uint16 public maxSlippageBps;
    uint32 public cooldownSec;
    /// @dev 0 = pending actions never expire
    uint32 public pendingTtlSec;
    uint256 public lastActionAt;
    bool private _initialized;

    mapping(address token => Limits) public limits;
    mapping(address adapter => bool) public allowedAdapters;
    mapping(address token => mapping(uint256 day => uint256)) public spent;

    event LimitsSet(address indexed token, Limits limits);
    event AdapterSet(address indexed adapter, bool allowed);
    event SettingsSet(uint16 maxSlippageBps, uint32 cooldownSec, uint32 pendingTtlSec);
    event PausedSet(bool paused);

    error NotOwner();
    error NotVault();
    error AlreadyInitialized();
    error LengthMismatch();
    error BadSlippage();

    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner();
        _;
    }

    modifier onlyVault() {
        if (msg.sender != vault) revert NotVault();
        _;
    }

    constructor() {
        _initialized = true; // lock the implementation
    }

    function initialize(
        address owner_,
        address vault_,
        address[] calldata tokens,
        Limits[] calldata limits_,
        address[] calldata adapters,
        uint16 maxSlippageBps_,
        uint32 cooldownSec_,
        uint32 pendingTtlSec_
    ) external {
        if (_initialized) revert AlreadyInitialized();
        _initialized = true;
        if (tokens.length != limits_.length) revert LengthMismatch();
        owner = owner_;
        vault = vault_;
        for (uint256 i; i < tokens.length; ++i) _setLimits(tokens[i], limits_[i]);
        for (uint256 i; i < adapters.length; ++i) _setAdapter(adapters[i], true);
        _setSettings(maxSlippageBps_, cooldownSec_, pendingTtlSec_);
    }

    // ───────────── vault-only ─────────────

    /// @dev ok=false: rejected for `reason`, nothing reserved. needsApproval: amountIn is over the approval
    /// threshold, so it is reserved but the vault must queue it.
    function reserve(Action calldata a) external onlyVault returns (bool ok, Reason reason, bool needsApproval) {
        (ok, reason) = _check(a, false);
        if (!ok) return (false, reason, false);
        spent[a.tokenIn][block.timestamp / 1 days] += a.amountIn;
        lastActionAt = block.timestamp;
        needsApproval = a.amountIn > limits[a.tokenIn].approvalThreshold;
    }

    /// @notice Release a reservation made on `day` (denied action).
    function release(address token, uint256 day, uint256 amount) external onlyVault {
        spent[token][day] -= amount;
    }

    // ───────────── owner ─────────────

    function setLimits(address token, Limits calldata l) external onlyOwner {
        _setLimits(token, l);
    }

    function setAdapter(address adapter, bool allowed) external onlyOwner {
        _setAdapter(adapter, allowed);
    }

    function setSettings(uint16 bps, uint32 cooldown, uint32 ttl) external onlyOwner {
        _setSettings(bps, cooldown, ttl);
    }

    function setPaused(bool p) external onlyOwner {
        paused = p;
        emit PausedSet(p);
    }

    // ───────────── views ─────────────

    /// @notice Full re-check used by approve(): skips daily cap + cooldown (reserved at queue time).
    function checkApproval(Action calldata a) external view returns (bool, Reason) {
        return _check(a, true);
    }

    function remainingToday(address token) public view returns (uint256) {
        uint256 cap = limits[token].dailyCap;
        uint256 s = spent[token][block.timestamp / 1 days];
        return s >= cap ? 0 : cap - s;
    }

    // ───────────── internals ─────────────

    /// @dev Spec order; first failure wins.
    function _check(Action calldata a, bool approval) internal view returns (bool, Reason) {
        if (paused) return (false, Reason.Paused);
        if (!allowedAdapters[a.adapter]) return (false, Reason.AdapterNotAllowed);
        if (a.tokenIn == a.tokenOut || !limits[a.tokenIn].allowed || !limits[a.tokenOut].allowed) {
            return (false, Reason.TokenNotAllowed);
        }
        Limits storage l = limits[a.tokenIn];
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

    function _setLimits(address token, Limits memory l) internal {
        limits[token] = l;
        emit LimitsSet(token, l);
    }

    function _setAdapter(address adapter, bool allowed) internal {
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
}
