// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Test} from "forge-std/Test.sol";
import {TestToken} from "../src/mocks/TestToken.sol";
import {MiniAMM} from "../src/mocks/MiniAMM.sol";
import {MiniAMMAdapter} from "../src/adapters/MiniAMMAdapter.sol";

contract MiniAMMTest is Test {
    TestToken usd;
    TestToken btc;
    MiniAMM amm;

    function setUp() public {
        usd = new TestToken("tUSD", "tUSD", 6);
        btc = new TestToken("tBTC", "tBTC", 8);
        amm = new MiniAMM(address(usd), address(btc));
        usd.mint(address(this), 1_000_000e6);
        btc.mint(address(this), 10e8);
        usd.approve(address(amm), type(uint256).max);
        btc.approve(address(amm), type(uint256).max);
        amm.addLiquidity(1_000_000e6, 10e8);
    }

    function test_swap_constantProductWithFee() public {
        uint256 amountIn = 1000e6;
        uint256 expected = (amountIn * 997 * 10e8) / (1_000_000e6 * 1000 + amountIn * 997);
        usd.mint(address(this), amountIn);
        uint256 out = amm.swap(address(usd), amountIn, expected, address(this));
        assertEq(out, expected);
        assertEq(btc.balanceOf(address(this)), expected);
        assertEq(amm.reserveA(), 1_000_000e6 + amountIn);
        assertEq(amm.reserveB(), 10e8 - expected);
    }

    function test_swap_reverseDirection() public {
        uint256 out = amm.swap(address(btc), 0, 0, address(this));
        assertEq(out, 0);
        btc.mint(address(this), 1e8);
        uint256 q = amm.getAmountOut(address(btc), 1e8);
        assertEq(amm.swap(address(btc), 1e8, q, address(this)), q);
    }

    function test_swap_revertsOnSlippage() public {
        usd.mint(address(this), 1000e6);
        uint256 q = amm.getAmountOut(address(usd), 1000e6);
        vm.expectRevert(MiniAMM.Slippage.selector);
        amm.swap(address(usd), 1000e6, q + 1, address(this));
    }

    function test_revertsOnBadToken() public {
        vm.expectRevert(MiniAMM.BadToken.selector);
        amm.getAmountOut(address(0xdead), 1);
    }

    function test_adapter_quoteMatchesAndWrongPairReverts() public {
        MiniAMMAdapter ad = new MiniAMMAdapter(amm);
        assertEq(ad.quote(address(usd), address(btc), 1000e6), amm.getAmountOut(address(usd), 1000e6));
        vm.expectRevert(MiniAMMAdapter.WrongPair.selector);
        ad.quote(address(usd), address(0xdead), 1);
    }
}
