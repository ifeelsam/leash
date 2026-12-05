// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Test} from "forge-std/Test.sol";
import {TestToken} from "../src/mocks/TestToken.sol";
import {MiniAMM} from "../src/mocks/MiniAMM.sol";
import {MiniAMMAdapter} from "../src/adapters/MiniAMMAdapter.sol";
import {LeashVault} from "../src/LeashVault.sol";
import {LeashFactory} from "../src/LeashFactory.sol";
import {MaliciousAdapter} from "./mocks/MaliciousAdapter.sol";

contract LeashVaultBase is Test {
    TestToken usd;
    TestToken btc;
    MiniAMM amm;
    MiniAMMAdapter adapter;
    LeashFactory factory;
    LeashVault vault;

    address owner = makeAddr("owner");
    address agent = makeAddr("agent");
    address stranger = makeAddr("stranger");

    // usd has 6 decimals. maxPerTx 1000, dailyCap 2000, approval above 500.
    uint256 constant MAX_TX = 1000e6;
    uint256 constant DAILY = 2000e6;
    uint256 constant THRESH = 500e6;

    function setUp() public virtual {
        vm.warp(10 days); // start of a UTC day
        usd = new TestToken("tUSD", "tUSD", 6);
        btc = new TestToken("tBTC", "tBTC", 8);
        amm = new MiniAMM(address(usd), address(btc));
        adapter = new MiniAMMAdapter(amm);
        usd.mint(address(this), 1_000_000e6);
        btc.mint(address(this), 10e8);
        usd.approve(address(amm), type(uint256).max);
        btc.approve(address(amm), type(uint256).max);
        amm.addLiquidity(1_000_000e6, 10e8);

        factory = new LeashFactory();
        address[] memory tokens = new address[](2);
        tokens[0] = address(usd);
        tokens[1] = address(btc);
        LeashVault.Limits[] memory limits = new LeashVault.Limits[](2);
        limits[0] = LeashVault.Limits(MAX_TX, DAILY, THRESH, true);
        limits[1] = LeashVault.Limits(type(uint256).max, type(uint256).max, type(uint256).max, true);
        address[] memory adapters = new address[](1);
        adapters[0] = address(adapter);
        vault = LeashVault(factory.createVault(owner, agent, tokens, limits, adapters, 100, 0, 1 days));
        usd.mint(address(vault), 100_000e6);
    }

    function act(uint256 amountIn, bytes32 h) internal view returns (LeashVault.Action memory a) {
        a = LeashVault.Action(
            address(adapter),
            address(usd),
            address(btc),
            amountIn,
            adapter.quote(address(usd), address(btc), amountIn) * 99 / 100,
            h
        );
    }

    function propose(LeashVault.Action memory a) internal returns (LeashVault.Status s, uint256 id) {
        vm.prank(agent);
        return vault.propose(a);
    }

    function expectRejected(LeashVault.Action memory a, LeashVault.Reason r) internal {
        vm.expectEmit(true, false, false, true, address(vault));
        emit LeashVault.ActionRejected(a.decisionHash, r);
        uint256 bal = usd.balanceOf(address(vault));
        (LeashVault.Status s,) = propose(a);
        assertEq(uint8(s), uint8(LeashVault.Status.Rejected));
        assertEq(usd.balanceOf(address(vault)), bal, "no funds move on rejection");
    }
}

contract LeashVaultRejectionTest is LeashVaultBase {
    function test_reject_paused() public {
        vm.prank(owner);
        vault.pause();
        expectRejected(act(100e6, "h"), LeashVault.Reason.Paused);
    }

    function test_reject_adapterNotAllowed() public {
        LeashVault.Action memory a = act(100e6, "h");
        a.adapter = address(new MaliciousAdapter());
        expectRejected(a, LeashVault.Reason.AdapterNotAllowed);
    }

    function test_reject_tokenNotAllowed() public {
        LeashVault.Action memory a = act(100e6, "h");
        a.tokenOut = address(0xdead);
        expectRejected(a, LeashVault.Reason.TokenNotAllowed);
    }

    function test_reject_sameToken() public {
        LeashVault.Action memory a = act(100e6, "h");
        a.tokenOut = a.tokenIn;
        expectRejected(a, LeashVault.Reason.TokenNotAllowed);
    }

    function test_reject_zeroAmount() public {
        LeashVault.Action memory a = act(100e6, "h");
        a.amountIn = 0;
        expectRejected(a, LeashVault.Reason.ZeroAmount);
    }

    function test_reject_overMaxPerTx() public {
        expectRejected(act(MAX_TX + 1, "h"), LeashVault.Reason.OverMaxPerTx);
    }

    function test_reject_overDailyCap() public {
        // 400 + 400 + 400 + 400 + 400 = 2000 (under threshold 500). Sixth is over the cap.
        for (uint256 i; i < 5; ++i) {
            (LeashVault.Status s,) = propose(act(400e6, bytes32(i)));
            assertEq(uint8(s), uint8(LeashVault.Status.Executed));
        }
        expectRejected(act(1e6, "over"), LeashVault.Reason.OverDailyCap);
    }

    function test_reject_cooldown() public {
        vm.prank(owner);
        vault.setCooldown(60);
        (LeashVault.Status s,) = propose(act(100e6, "1"));
        assertEq(uint8(s), uint8(LeashVault.Status.Executed));
        expectRejected(act(100e6, "2"), LeashVault.Reason.Cooldown);
        vm.warp(block.timestamp + 60);
        (s,) = propose(act(100e6, "3"));
        assertEq(uint8(s), uint8(LeashVault.Status.Executed));
    }

    function test_reject_slippage() public {
        LeashVault.Action memory a = act(100e6, "h");
        a.minOut = 0; // agent asks for any price: worse than quote minus 1%
        expectRejected(a, LeashVault.Reason.Slippage);
    }

    function test_rejectionOrder_pausedBeatsEverything() public {
        vm.prank(owner);
        vault.pause();
        LeashVault.Action memory a = act(MAX_TX * 10, "h");
        a.adapter = address(0xbad);
        expectRejected(a, LeashVault.Reason.Paused);
    }
}

contract LeashVaultFlowTest is LeashVaultBase {
    function test_executed_updatesSpendAndBalances() public {
        LeashVault.Action memory a = act(300e6, "h1");
        uint256 q = adapter.quote(address(usd), address(btc), 300e6);
        vm.expectEmit(true, true, false, true, address(vault));
        emit LeashVault.ActionExecuted("h1", address(adapter), address(usd), address(btc), 300e6, q);
        (LeashVault.Status s,) = propose(a);
        assertEq(uint8(s), uint8(LeashVault.Status.Executed));
        assertEq(usd.balanceOf(address(vault)), 100_000e6 - 300e6);
        assertEq(btc.balanceOf(address(vault)), q);
        assertEq(vault.remainingToday(address(usd)), DAILY - 300e6);
        assertEq(usd.allowance(address(vault), address(adapter)), 0, "allowance reset");
    }

    function test_queued_reservesBudget_approveExecutes() public {
        (LeashVault.Status s, uint256 id) = propose(act(800e6, "big"));
        assertEq(uint8(s), uint8(LeashVault.Status.Queued));
        assertEq(usd.balanceOf(address(vault)), 100_000e6, "nothing moved yet");
        assertEq(vault.remainingToday(address(usd)), DAILY - 800e6, "reserved");

        vm.prank(owner);
        vault.approve(id);
        assertEq(usd.balanceOf(address(vault)), 100_000e6 - 800e6);
        assertGt(btc.balanceOf(address(vault)), 0);
        assertEq(vault.remainingToday(address(usd)), DAILY - 800e6, "not double counted");
        assertEq(uint8(vault.pending(id).state), uint8(LeashVault.PendingState.Approved));

        vm.prank(owner);
        vm.expectRevert(LeashVault.NotPending.selector);
        vault.approve(id);
    }

    function test_queued_denyReleasesBudget() public {
        (, uint256 id) = propose(act(800e6, "big"));
        vm.prank(owner);
        vault.deny(id);
        assertEq(vault.remainingToday(address(usd)), DAILY);
        assertEq(usd.balanceOf(address(vault)), 100_000e6);
        vm.prank(owner);
        vm.expectRevert(LeashVault.NotPending.selector);
        vault.deny(id);
    }

    function test_approve_failsAfterTtl() public {
        (, uint256 id) = propose(act(800e6, "big"));
        vm.warp(block.timestamp + 1 days + 1);
        vm.prank(owner);
        vm.expectRevert(LeashVault.Expired.selector);
        vault.approve(id);
        // owner can still deny to release the reservation (same day bucket as queue time)
        vm.prank(owner);
        vault.deny(id);
    }

    function test_approve_rechecksPolicy() public {
        (, uint256 id) = propose(act(800e6, "big"));
        vm.startPrank(owner);
        vault.pause();
        vm.expectRevert(abi.encodeWithSelector(LeashVault.CheckFailed.selector, LeashVault.Reason.Paused));
        vault.approve(id);
        vault.unpause();
        vault.setLimits(address(usd), LeashVault.Limits(500e6, DAILY, THRESH, true));
        vm.expectRevert(abi.encodeWithSelector(LeashVault.CheckFailed.selector, LeashVault.Reason.OverMaxPerTx));
        vault.approve(id);
        vm.stopPrank();
    }

    function test_dailyCap_resetsNextUtcDay() public {
        for (uint256 i; i < 5; ++i) propose(act(400e6, bytes32(i)));
        assertEq(vault.remainingToday(address(usd)), 0);
        vm.warp((block.timestamp / 1 days + 1) * 1 days);
        assertEq(vault.remainingToday(address(usd)), DAILY);
        (LeashVault.Status s,) = propose(act(400e6, "next"));
        assertEq(uint8(s), uint8(LeashVault.Status.Executed));
    }

    function test_accessControl() public {
        LeashVault.Action memory a = act(1e6, "h");
        vm.prank(stranger);
        vm.expectRevert(LeashVault.NotAgent.selector);
        vault.propose(a);
        vm.prank(owner);
        vm.expectRevert(LeashVault.NotAgent.selector);
        vault.propose(a);

        bytes[] memory calls = new bytes[](8);
        calls[0] = abi.encodeCall(vault.approve, (0));
        calls[1] = abi.encodeCall(vault.deny, (0));
        calls[2] = abi.encodeCall(vault.setLimits, (address(usd), LeashVault.Limits(1, 1, 1, true)));
        calls[3] = abi.encodeCall(vault.setAdapter, (address(adapter), false));
        calls[4] = abi.encodeCall(vault.setSlippage, (5000));
        calls[5] = abi.encodeCall(vault.setCooldown, (1));
        calls[6] = abi.encodeCall(vault.pause, ());
        calls[7] = abi.encodeCall(vault.withdraw, (address(usd), agent, 1));
        address[2] memory callers = [agent, stranger];
        for (uint256 c; c < callers.length; ++c) {
            for (uint256 i; i < calls.length; ++i) {
                vm.prank(callers[c]);
                (bool ok, bytes memory ret) = address(vault).call(calls[i]);
                assertFalse(ok);
                assertEq(bytes4(ret), LeashVault.NotOwner.selector);
            }
        }
    }

    function test_ownerAdmin_withdrawAndSetAgent() public {
        vm.startPrank(owner);
        vault.withdraw(address(usd), owner, 1000e6);
        assertEq(usd.balanceOf(owner), 1000e6);
        vault.setAgent(stranger);
        vm.stopPrank();
        LeashVault.Action memory a = act(1e6, "h"); // external call: build before pranking
        vm.prank(agent);
        vm.expectRevert(LeashVault.NotAgent.selector);
        vault.propose(a);
    }

    function test_slippageBoundCapped() public {
        vm.prank(owner);
        vm.expectRevert(LeashVault.BadSlippage.selector);
        vault.setSlippage(10_001);
    }

    function test_cannotReinitialize() public {
        address[] memory t;
        LeashVault.Limits[] memory l;
        address[] memory ad;
        vm.expectRevert(LeashVault.AlreadyInitialized.selector);
        vault.initialize(stranger, stranger, t, l, ad, 0, 0, 0);
        LeashVault impl = LeashVault(factory.implementation());
        vm.expectRevert(LeashVault.AlreadyInitialized.selector);
        impl.initialize(stranger, stranger, t, l, ad, 0, 0, 0);
    }

    function test_policySummary() public view {
        LeashVault.PolicySummary memory s = vault.policySummary();
        assertEq(s.owner, owner);
        assertEq(s.agent, agent);
        assertEq(s.tokens.length, 2);
        assertEq(s.limits[0].dailyCap, DAILY);
        assertEq(s.remainingToday[0], DAILY);
        assertEq(s.adapters[0], address(adapter));
        assertTrue(s.adapterAllowed[0]);
        assertEq(s.maxSlippageBps, 100);
    }

    /// allowed -> queued -> approved -> rejected (cap) -> paused -> rejected (paused)
    function test_scenario_fullLifecycle() public {
        (LeashVault.Status s,) = propose(act(200e6, "1"));
        assertEq(uint8(s), uint8(LeashVault.Status.Executed));

        uint256 id;
        (s, id) = propose(act(900e6, "2"));
        assertEq(uint8(s), uint8(LeashVault.Status.Queued));
        vm.prank(owner);
        vault.approve(id);

        // spent 1100 so far; 1000 more would break the 2000 cap (and is queued-size, but the cap check comes first)
        expectRejected(act(1000e6, "3"), LeashVault.Reason.OverDailyCap);

        vm.prank(owner);
        vault.pause();
        expectRejected(act(10e6, "4"), LeashVault.Reason.Paused);
    }
}

contract LeashVaultMaliciousAdapterTest is LeashVaultBase {
    MaliciousAdapter bad;

    function setUp() public override {
        super.setUp();
        bad = new MaliciousAdapter();
        vm.prank(owner);
        vault.setAdapter(address(bad), true);
    }

    function _badAction(uint256 amountIn) internal view returns (LeashVault.Action memory a) {
        a = LeashVault.Action(address(bad), address(usd), address(btc), amountIn, amountIn, "bad");
    }

    function test_adapterCannotPullMoreThanAmountIn() public {
        bad.setMode(0);
        uint256 bal = usd.balanceOf(address(vault));
        vm.prank(agent);
        vm.expectRevert(); // ERC20InsufficientAllowance: vault approved exactly amountIn
        vault.propose(_badAction(100e6));
        assertEq(usd.balanceOf(address(vault)), bal);
    }

    function test_adapterLyingAboutOutputIsCaught() public {
        bad.setMode(1);
        uint256 bal = usd.balanceOf(address(vault));
        vm.prank(agent);
        vm.expectRevert(LeashVault.InsufficientOutput.selector); // takes funds, sends nothing back
        vault.propose(_badAction(100e6));
        assertEq(usd.balanceOf(address(vault)), bal, "whole tx reverted");
        assertEq(usd.allowance(address(vault), address(bad)), 0);
    }
}

contract LeashVaultFuzzTest is LeashVaultBase {
    function testFuzz_dailySpendNeverExceedsCap(uint256[12] memory amounts) public {
        // all actions on the same day, no cooldown. Approve every queued action.
        uint256 today = block.timestamp / 1 days;
        for (uint256 i; i < amounts.length; ++i) {
            uint256 amt = bound(amounts[i], 0, 1500e6);
            LeashVault.Action memory a = act(amt == 0 ? 1 : amt, bytes32(i));
            if (amt == 0) a.amountIn = 0;
            (LeashVault.Status s, uint256 id) = propose(a);
            if (s == LeashVault.Status.Queued && i % 2 == 0) {
                vm.prank(owner);
                vault.approve(id);
            } else if (s == LeashVault.Status.Queued) {
                vm.prank(owner);
                vault.deny(id);
            }
            assertLe(vault.spent(address(usd), today), DAILY);
        }
        // real balance change never exceeds cap either
        assertLe(100_000e6 - usd.balanceOf(address(vault)), DAILY);
    }
}

contract LeashFactoryTest is LeashVaultBase {
    function test_createVault_emitsAndInitializes() public {
        address[] memory tokens = new address[](1);
        tokens[0] = address(usd);
        LeashVault.Limits[] memory limits = new LeashVault.Limits[](1);
        limits[0] = LeashVault.Limits(1, 2, 1, true);
        address[] memory adapters = new address[](0);
        vm.expectEmit(true, true, false, false, address(factory));
        emit LeashFactory.VaultCreated(owner, agent, address(0));
        LeashVault v = LeashVault(factory.createVault(owner, agent, tokens, limits, adapters, 50, 10, 100));
        assertEq(v.owner(), owner);
        assertEq(v.agent(), agent);
        assertEq(v.getLimits(address(usd)).dailyCap, 2);
        assertEq(v.maxSlippageBps(), 50);
        assertTrue(address(v) != address(vault));
    }
}
