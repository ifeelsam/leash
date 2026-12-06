// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Script, console} from "forge-std/Script.sol";
import {TestToken} from "../src/mocks/TestToken.sol";
import {MiniAMM} from "../src/mocks/MiniAMM.sol";
import {LeashFactory} from "../src/LeashFactory.sol";
import {Limits} from "../src/LeashTypes.sol";

/// @notice Seeds pool liquidity (1 tBTC = 100,000 tUSD), creates a funded demo vault, adds it to the deployments json.
/// Env: DEPLOYER_PRIVATE_KEY, AGENT_PRIVATE_KEY, LEASH_NETWORK
contract Seed is Script {
    function run() external {
        string memory network = vm.envOr("LEASH_NETWORK", string("local"));
        string memory path = string.concat("../deployments/", network, ".json");
        string memory json = vm.readFile(path);
        TestToken usd = TestToken(vm.parseJsonAddress(json, ".tUSD"));
        TestToken btc = TestToken(vm.parseJsonAddress(json, ".tBTC"));
        MiniAMM amm = MiniAMM(vm.parseJsonAddress(json, ".miniAMM"));
        address adapter = vm.parseJsonAddress(json, ".miniAMMAdapter");
        LeashFactory factory = LeashFactory(vm.parseJsonAddress(json, ".factory"));

        uint256 pk = vm.envUint("DEPLOYER_PRIVATE_KEY");
        address owner = vm.addr(pk);
        address agent = vm.addr(vm.envUint("AGENT_PRIVATE_KEY"));

        vm.startBroadcast(pk);
        usd.mint(owner, 1_000_000e6 + 10_000e6);
        btc.mint(owner, 10e8);
        usd.approve(address(amm), type(uint256).max);
        btc.approve(address(amm), type(uint256).max);
        amm.addLiquidity(1_000_000e6, 10e8);
        (address vault, address policy) = _createVault(factory, owner, agent, address(usd), address(btc), adapter);
        usd.transfer(vault, 10_000e6);
        vm.stopBroadcast();

        vm.serializeAddress("s", "demoVault", vault);
        vm.serializeAddress("s", "demoPolicy", policy);
        vm.serializeAddress("s", "demoOwner", owner);
        vm.serializeAddress("s", "demoAgent", agent);
        vm.serializeUint("s", "chainId", block.chainid);
        vm.serializeAddress("s", "tUSD", address(usd));
        vm.serializeAddress("s", "tBTC", address(btc));
        vm.serializeAddress("s", "miniAMM", address(amm));
        vm.serializeAddress("s", "miniAMMAdapter", adapter);
        vm.serializeAddress("s", "vaultImpl", vm.parseJsonAddress(json, ".vaultImpl"));
        vm.serializeAddress("s", "policyImpl", vm.parseJsonAddress(json, ".policyImpl"));
        vm.serializeAddress("s", "lens", vm.parseJsonAddress(json, ".lens"));
        vm.writeJson(vm.serializeAddress("s", "factory", address(factory)), path);
        console.log("demo vault", vault);
    }

    function _createVault(LeashFactory factory, address owner, address agent, address usd, address btc, address adapter)
        internal
        returns (address, address)
    {
        address[] memory tokens = new address[](2);
        tokens[0] = usd;
        tokens[1] = btc;
        Limits[] memory limits = new Limits[](2);
        // tUSD: max 1,000 per tx, 2,000/day, approval above 500. tBTC is receive-only (never spent by the demo).
        limits[0] = Limits(1_000e6, 2_000e6, 500e6, true);
        limits[1] = Limits(1e8, 1e8, 1e8, true);
        address[] memory adapters = new address[](1);
        adapters[0] = adapter;
        return factory.createVault(owner, agent, tokens, limits, adapters, 100, 0, 1 days);
    }
}
