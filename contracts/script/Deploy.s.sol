// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Script, console} from "forge-std/Script.sol";
import {TestToken} from "../src/mocks/TestToken.sol";
import {MiniAMM} from "../src/mocks/MiniAMM.sol";
import {MiniAMMAdapter} from "../src/adapters/MiniAMMAdapter.sol";
import {LeashFactory} from "../src/LeashFactory.sol";
import {LeashVault} from "../src/LeashVault.sol";
import {LeashPolicy} from "../src/LeashPolicy.sol";
import {LeashLens} from "../src/LeashLens.sol";

/// @notice Deploys tokens, AMM pool, adapter, factory. Writes ../deployments/$LEASH_NETWORK.json (default "local").
/// Env: DEPLOYER_PRIVATE_KEY, LEASH_NETWORK
contract Deploy is Script {
    function run() external {
        string memory network = vm.envOr("LEASH_NETWORK", string("local"));
        vm.startBroadcast(vm.envUint("DEPLOYER_PRIVATE_KEY"));
        TestToken usd = new TestToken("Leash USD", "tUSD", 6);
        TestToken btc = new TestToken("Leash BTC", "tBTC", 8);
        MiniAMM amm = new MiniAMM(address(usd), address(btc));
        MiniAMMAdapter adapter = new MiniAMMAdapter(amm);
        LeashVault vaultImpl = new LeashVault();
        LeashPolicy policyImpl = new LeashPolicy();
        LeashFactory factory = new LeashFactory(address(vaultImpl), address(policyImpl));
        LeashLens lens = new LeashLens();
        vm.stopBroadcast();

        string memory k = "d";
        vm.serializeUint(k, "chainId", block.chainid);
        vm.serializeAddress(k, "tUSD", address(usd));
        vm.serializeAddress(k, "tBTC", address(btc));
        vm.serializeAddress(k, "miniAMM", address(amm));
        vm.serializeAddress(k, "miniAMMAdapter", address(adapter));
        vm.serializeAddress(k, "vaultImpl", address(vaultImpl));
        vm.serializeAddress(k, "policyImpl", address(policyImpl));
        vm.serializeAddress(k, "lens", address(lens));
        string memory json = vm.serializeAddress(k, "factory", address(factory));
        string memory path = string.concat("../deployments/", network, ".json");
        vm.writeJson(json, path);
        console.log("wrote", path);
    }
}
