import { keccak256, toBytes } from "viem";
import { z } from "zod";

/** What the LLM must return. Everything is validated; anything else becomes a hold. */
export const Decision = z.object({
  action: z.enum(["buy", "hold"]),
  tokenIn: z.string().min(1).max(12),
  tokenOut: z.string().min(1).max(12),
  /** decimal amount of tokenIn, e.g. "100" or "12.5" */
  amountIn: z.string().regex(/^\d{1,18}(\.\d{1,8})?$/),
  confidence: z.number().min(0).max(1),
  reasoning: z.string().min(1).max(240),
  inputsUsed: z.record(z.string(), z.union([z.number(), z.string()])),
});
export type Decision = z.infer<typeof Decision>;

export const HOLD = (why: string): Decision => ({ action: "hold", tokenIn: "tUSD", tokenOut: "tBTC", amountIn: "0", confidence: 0, reasoning: why.slice(0, 240), inputsUsed: {} });

/** Validates untrusted LLM output. Invalid → hold (never throws). */
export function parseDecision(raw: unknown): { decision: Decision; valid: boolean } {
  const r = Decision.safeParse(raw);
  return r.success ? { decision: r.data, valid: true } : { decision: HOLD("invalid model output, holding"), valid: false };
}

/** Canonical JSON: sorted keys at every depth, no whitespace, bigint → decimal string. Same input → same bytes. */
export function canonicalJson(v: unknown): string {
  const norm = (x: unknown): unknown =>
    typeof x === "bigint" ? x.toString()
    : Array.isArray(x) ? x.map(norm)
    : x && typeof x === "object" ? Object.fromEntries(Object.entries(x as object).filter(([, y]) => y !== undefined).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)).map(([k, y]) => [k, norm(y)]))
    : x;
  return JSON.stringify(norm(v));
}

export const hashRecord = (record: unknown): `0x${string}` => keccak256(toBytes(canonicalJson(record)));

/** The record that gets hashed and logged to HCS before the transaction. The hash goes onchain as Action.decisionHash. */
export type DecisionRecord = {
  v: 1;
  agent: string;
  chainId: number;
  vault: string;
  ts: number; // unix seconds
  inputs: Record<string, number | string>;
  decision: Decision;
  action: { adapter: string; tokenIn: string; tokenOut: string; amountIn: string; minOut: string };
};
