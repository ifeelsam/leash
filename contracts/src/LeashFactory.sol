// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Clones} from "@openzeppelin/contracts/proxy/Clones.sol";
import {LeashVault} from "./LeashVault.sol";

/// @notice Deploys LeashVault EIP-1167 clones. One factory per chain.
contract LeashFactory {
    address public immutable implementation;

    event VaultCreated(address indexed owner, address indexed agent, address vault);

    constructor() {
        implementation = address(new LeashVault());
    }

    function createVault(
        address owner,
        address agent,
        address[] calldata tokens,
        LeashVault.Limits[] calldata limits,
        address[] calldata adapters,
        uint16 maxSlippageBps,
        uint32 cooldownSec,
        uint32 pendingTtlSec
    ) external returns (address vault) {
        vault = Clones.clone(implementation);
        LeashVault(vault).initialize(owner, agent, tokens, limits, adapters, maxSlippageBps, cooldownSec, pendingTtlSec);
        emit VaultCreated(owner, agent, vault);
    }
}
