import { describe, expect, it } from "vitest";
import { canonicalJson, hashRecord, parseDecision } from "./decision";
import { precheck, remainingToday } from "./policy";
import { computeSignals } from "./prices";
import type { PolicyState } from "./types";

const A = "0x00000000000000000000000000000000000000a1" as const; // adapter
const U = "0x00000000000000000000000000000000000000b1" as const; // tUSD
const B = "0x00000000000000000000000000000000000000b2" as const; // tBTC
const state = (over: Partial<PolicyState> = {}): PolicyState => ({
  now: 1_000_000, paused: false, maxSlippageBps: 100, cooldownSec: 0, lastActionAt: 0,
  limits: { [U]: { maxPerTx: 1000n, dailyCap: 2000n, approvalThreshold: 500n, allowed: true }, [B]: { maxPerTx: 1n, dailyCap: 1n, approvalThreshold: 1n, allowed: true } },
  allowedAdapters: { [A]: true }, spentToday: { [U]: 0n }, ...over,
});
const act = (amountIn: bigint, minOut = 99n) => ({ adapter: A, tokenIn: U, tokenOut: B, amountIn, minOut });

describe("precheck mirrors LeashPolicy._check order", () => {
  it("ok, and flags approval above threshold", () => {
    expect(precheck(state(), act(100n), 100n)).toEqual({ ok: true, needsApproval: false });
    expect(precheck(state(), act(800n, 800n), 800n)).toEqual({ ok: true, needsApproval: true });
  });
  it("every reason", () => {
    expect(precheck(state({ paused: true }), act(1n), 1n)).toEqual({ ok: false, reason: "Paused" });
    expect(precheck(state({ allowedAdapters: {} }), act(1n), 1n)).toEqual({ ok: false, reason: "AdapterNotAllowed" });
    expect(precheck(state(), { ...act(1n), tokenOut: U }, 1n)).toEqual({ ok: false, reason: "TokenNotAllowed" });
    expect(precheck(state(), act(0n), 0n)).toEqual({ ok: false, reason: "ZeroAmount" });
    expect(precheck(state(), act(1001n), 1001n)).toEqual({ ok: false, reason: "OverMaxPerTx" });
    expect(precheck(state({ spentToday: { [U]: 1500n } }), act(600n), 600n)).toEqual({ ok: false, reason: "OverDailyCap" });
    expect(precheck(state({ cooldownSec: 60, lastActionAt: 999_990 }), act(1n), 1n)).toEqual({ ok: false, reason: "Cooldown" });
    expect(precheck(state(), act(100n, 98n), 100n)).toEqual({ ok: false, reason: "Slippage" });
    expect(precheck(state(), act(100n), null)).toEqual({ ok: false, reason: "Slippage" });
  });
  it("paused beats everything", () => {
    expect(precheck(state({ paused: true, allowedAdapters: {} }), act(0n), null)).toEqual({ ok: false, reason: "Paused" });
  });
  it("remainingToday", () => {
    expect(remainingToday(state({ spentToday: { [U]: 1500n } }), U)).toBe(500n);
    expect(remainingToday(state({ spentToday: { [U]: 2500n } }), U)).toBe(0n);
  });
});

describe("decision", () => {
  const good = { action: "buy", tokenIn: "tUSD", tokenOut: "tBTC", amountIn: "100", confidence: 0.7, reasoning: "ok", inputsUsed: { price: 1 } };
  it("accepts valid output", () => expect(parseDecision(good).valid).toBe(true));
  it("invalid output becomes a hold", () => {
    for (const bad of [null, {}, { ...good, amountIn: "-5" }, { ...good, confidence: 3 }, { ...good, action: "sell" }]) {
      const r = parseDecision(bad);
      expect(r.valid).toBe(false);
      expect(r.decision.action).toBe("hold");
    }
  });
  it("sanitises long reasoning and nested inputs instead of trusting them", () => {
    const r = parseDecision({ ...good, reasoning: "x".repeat(300), inputsUsed: { a: 1, b: [], c: { d: 1 }, e: "s", f: true } });
    expect(r.valid).toBe(true);
    expect(r.decision.reasoning.length).toBe(240);
    expect(r.decision.inputsUsed).toEqual({ a: 1, e: "s", f: true });
  });
  it("canonical hashing is order independent and stable", () => {
    const a = { b: 1, a: { d: 2n, c: [3, { y: 1, x: 2 }] } };
    const b = { a: { c: [3, { x: 2, y: 1 }], d: 2n }, b: 1 };
    expect(canonicalJson(a)).toBe('{"a":{"c":[3,{"x":2,"y":1}],"d":"2"},"b":1}');
    expect(hashRecord(a)).toBe(hashRecord(b));
    expect(hashRecord(a)).not.toBe(hashRecord({ ...a, b: 2 }));
  });
});

describe("signals", () => {
  it("computes ma, vol and deviation in code", () => {
    const closes = Array.from({ length: 30 }, (_, i) => 100 + (i % 2 ? 1 : -1));
    const s = computeSignals(closes);
    expect(s.price).toBe(101);
    expect(s.ma24h).toBeCloseTo(100, 0);
    expect(s.vol24h).toBeGreaterThan(0);
    expect(s.candles).toBe(24);
  });
});
