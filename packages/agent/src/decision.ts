import { z } from "zod";

/** What the LLM must return. Everything is validated; anything else becomes a hold. */
export const Decision = z.object({
  action: z.enum(["buy", "hold"]),
  tokenIn: z.string().min(1).max(12),
  tokenOut: z.string().min(1).max(12),
  /** decimal amount of tokenIn, e.g. "100" or "12.5" */
  amountIn: z.string().regex(/^\d{1,18}(\.\d{1,8})?$/),
  confidence: z.number().min(0).max(1),
  reasoning: z.string().min(1).transform((r) => r.slice(0, 240)),
  // keep only primitive values; nested structures the model may add are dropped, not trusted
  inputsUsed: z.record(z.string(), z.unknown()).transform((o) => Object.fromEntries(Object.entries(o).filter(([, v]) => ["number", "string", "boolean"].includes(typeof v))) as Record<string, number | string | boolean>),
});
export type Decision = z.infer<typeof Decision>;

export const HOLD = (why: string): Decision => ({ action: "hold", tokenIn: "tUSD", tokenOut: "tBTC", amountIn: "0", confidence: 0, reasoning: why.slice(0, 240), inputsUsed: {} });

/** Validates untrusted LLM output. Invalid → hold (never throws). */
export function parseDecision(raw: unknown): { decision: Decision; valid: boolean } {
  const r = Decision.safeParse(raw);
  return r.success ? { decision: r.data, valid: true } : { decision: HOLD("invalid model output, holding"), valid: false };
}

export { canonicalJson, hashRecord } from "@leash/shared";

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
