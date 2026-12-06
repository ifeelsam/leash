// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Clones} from "@openzeppelin/contracts/proxy/Clones.sol";
import {Limits} from "./LeashTypes.sol";
import {LeashVault} from "./LeashVault.sol";
import {LeashPolicy} from "./LeashPolicy.sol";

/// @notice Deploys vault+policy EIP-1167 clone pairs. One factory per chain. Takes the implementation addresses
/// (deployed separately) so no single deploy tx exceeds Tachi's 1M gas cap.
contract LeashFactory {
    address public immutable vaultImpl;
    address public immutable policyImpl;

    event VaultCreated(address indexed owner, address indexed agent, address vault, address policy);

    constructor(address vaultImpl_, address policyImpl_) {
        vaultImpl = vaultImpl_;
        policyImpl = policyImpl_;
    }

    function createVault(
        address owner,
        address agent,
        address[] calldata tokens,
        Limits[] calldata limits,
        address[] calldata adapters,
        uint16 maxSlippageBps,
        uint32 cooldownSec,
        uint32 pendingTtlSec
    ) external returns (address vault, address policy) {
        vault = Clones.clone(vaultImpl);
        policy = Clones.clone(policyImpl);
        LeashPolicy(policy).initialize(owner, vault, tokens, limits, adapters, maxSlippageBps, cooldownSec, pendingTtlSec);
        LeashVault(vault).initialize(owner, agent, LeashPolicy(policy));
        emit VaultCreated(owner, agent, vault, policy);
    }
}
