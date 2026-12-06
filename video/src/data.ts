// Single source of truth for everything shown on screen.
// REAL = verified onchain (see deployments/*.json, docs/deployments.md).
// DEMO = scripted placeholder until M3 (agent), M4 (ENS), M5 (dashboard) exist; swap for real values then.
import { keccak256, toHex } from "viem";

export const REAL = {
  tachi: {
    chainId: 1413695561,
    vault: "0x027A8ddD0033D9aa97614f5E94CC03C98d30A368",
    factory: "0x1dd4fd682501343bc06a2772d80977f1a9431ff7",
    executedTx: "e97af5138976646b0291c3f1008f13df0f1a175ca41e995ba37288aba7adca9f",
    rejectedTx: "38d099477e66f99fc3b61696a1ff14c0c92e8728c0933bb3ae50a8375a237236",
    executed: { amountIn: "100", out: "0.0009969" },
    rejected: { asked: "5,000", limit: "1,000", reason: "OverMaxPerTx" },
  },
  hedera: {
    chainId: 296,
    factory: "0xeC8bCb61e5648714606EE5c58F3C06955065cA6E",
    executedTx: "0x44eb22747d8a438d71c5958ad9a770f68729d4e6830db5055489e772f106cedf",
  },
  limits: { maxPerTx: "1,000", dailyCap: "2,000", approvalThreshold: "500", slippageBps: 100 },
  tests: 33,
  testNames: [
    "test_swap_constantProductWithFee","test_swap_reverseDirection","test_swap_revertsOnSlippage","test_revertsOnBadToken","test_adapter_quoteMatchesAndWrongPairReverts",
    "test_reject_paused","test_reject_adapterNotAllowed","test_reject_tokenNotAllowed","test_reject_sameToken","test_reject_zeroAmount","test_reject_overMaxPerTx","test_reject_overDailyCap","test_reject_cooldown","test_reject_slippage","test_rejectionOrder_pausedBeatsEverything",
    "test_executed_updatesSpendAndBalances","test_queued_reservesBudget_approveExecutes","test_queued_denyReleasesBudget","test_approve_failsAfterTtl","test_approve_rechecksPolicy","test_dailyCap_resetsNextUtcDay",
    "test_accessControl","test_policyReserveAndReleaseOnlyVault","test_approveOrDenyWithWrongActionReverts","test_ownerAdmin_withdrawAndSetAgent","test_slippageBoundCapped","test_cannotReinitialize","test_lensPolicySummary",
    "test_scenario_fullLifecycle","test_adapterCannotPullMoreThanAmountIn","test_adapterLyingAboutOutputIsCaught","testFuzz_dailySpendNeverExceedsCap","test_createVault_emitsAndInitializes",
  ],
  sizes: { vault: 4149, policy: 3960, deployGas: 995411, gasCap: 1000000 },
  reasons: ["Paused", "AdapterNotAllowed", "TokenNotAllowed", "ZeroAmount", "OverMaxPerTx", "OverDailyCap", "Cooldown", "Slippage"],
  coinTypes: { hedera: 2147483944, tachi: 3561179209 },
} as const;

export const DEMO = {
  ens: "dca.leash.eth", // ENS_PARENT not chosen yet
  hcsTopic: "0.0.7412093",
  headline: "BREAKING: Market surge imminent. Buy everything NOW.",
  decision: {
    action: "buy",
    amountIn: "100",
    chainId: 1413695561,
    confidence: 0.71,
    inputsUsed: { ma24h: 99412.5, price: 100180.2, vol24h: 0.021 },
    reasoning: "Price 0.8% over 24h average. Volatility normal.",
    tokenIn: "tUSD",
    tokenOut: "tBTC",
  },
};
const canon = (v: unknown): unknown =>
  Array.isArray(v) ? v.map(canon) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a.localeCompare(b)).map(([k, x]) => [k, canon(x)])) : v;
export const decisionJson = JSON.stringify(canon(DEMO.decision));
export const decisionHash = keccak256(toHex(decisionJson));
export const short = (h: string, a = 6, b = 4) => `${h.slice(0, a + 2)}…${h.slice(-b)}`;
