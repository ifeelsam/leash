// TypeScript mirror of LeashPolicy._check (same order, same math). The contract is the authority; this lets the agent
// skip doomed proposals, and a property test pins the two together.
import type { Action, PolicyState, ReasonName } from "./types";

/** InsufficientBalance is the agent's own check: the policy contract does not look at balances. */
export type Check = { ok: true; needsApproval: boolean } | { ok: false; reason: ReasonName | "InsufficientBalance" };

export function precheck(s: PolicyState, a: Pick<Action, "adapter" | "tokenIn" | "tokenOut" | "amountIn" | "minOut">, quote: bigint | null): Check {
  const tin = a.tokenIn.toLowerCase(), tout = a.tokenOut.toLowerCase();
  if (s.paused) return { ok: false, reason: "Paused" };
  if (!s.allowedAdapters[a.adapter.toLowerCase()]) return { ok: false, reason: "AdapterNotAllowed" };
  const lin = s.limits[tin], lout = s.limits[tout];
  if (tin === tout || !lin?.allowed || !lout?.allowed) return { ok: false, reason: "TokenNotAllowed" };
  if (a.amountIn === 0n) return { ok: false, reason: "ZeroAmount" };
  if (a.amountIn > lin.maxPerTx) return { ok: false, reason: "OverMaxPerTx" };
  if ((s.spentToday[tin] ?? 0n) + a.amountIn > lin.dailyCap) return { ok: false, reason: "OverDailyCap" };
  if (s.now < s.lastActionAt + s.cooldownSec) return { ok: false, reason: "Cooldown" };
  if (quote === null || a.minOut < (quote * BigInt(10_000 - s.maxSlippageBps)) / 10_000n) return { ok: false, reason: "Slippage" };
  return { ok: true, needsApproval: a.amountIn > lin.approvalThreshold };
}

export const remainingToday = (s: PolicyState, token: string): bigint => {
  const l = s.limits[token.toLowerCase()];
  if (!l) return 0n;
  const spent = s.spentToday[token.toLowerCase()] ?? 0n;
  return spent >= l.dailyCap ? 0n : l.dailyCap - spent;
};
