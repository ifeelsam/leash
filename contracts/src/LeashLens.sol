// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Limits} from "./LeashTypes.sol";
import {LeashVault} from "./LeashVault.sol";
import {LeashPolicy} from "./LeashPolicy.sol";

/// @notice Stateless read helper: one call returns everything the dashboard needs for a vault.
/// Separate contract so the vault and policy stay small enough to deploy on Tachi.
contract LeashLens {
    struct PolicySummary {
        address vault;
        address policy;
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

    function policySummary(LeashVault vault, address[] calldata tokens, address[] calldata adapters) external view returns (PolicySummary memory s) {
        LeashPolicy p = vault.policy();
        s.vault = address(vault);
        s.policy = address(p);
        s.owner = vault.owner();
        s.agent = vault.agent();
        s.paused = p.paused();
        s.maxSlippageBps = p.maxSlippageBps();
        s.cooldownSec = p.cooldownSec();
        s.pendingTtlSec = p.pendingTtlSec();
        s.lastActionAt = p.lastActionAt();
        s.nextId = vault.nextId();
        s.tokens = tokens;
        uint256 n = tokens.length;
        s.limits = new Limits[](n);
        s.remainingToday = new uint256[](n);
        for (uint256 i; i < n; ++i) {
            (uint256 a, uint256 b, uint256 c, bool d) = p.limits(tokens[i]);
            s.limits[i] = Limits(a, b, c, d);
            s.remainingToday[i] = p.remainingToday(tokens[i]);
        }
        s.adapters = adapters;
        uint256 m = adapters.length;
        s.adapterAllowed = new bool[](m);
        for (uint256 i; i < m; ++i) s.adapterAllowed[i] = p.allowedAdapters(adapters[i]);
    }
}
