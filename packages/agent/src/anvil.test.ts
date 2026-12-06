// Integration: deploys the real contracts on a local anvil and checks (1) runOnce end to end with a scripted decider,
// (2) property test: the TS pre-check agrees with the contract on random actions.
import { execFileSync, spawn, type ChildProcess } from "node:child_process";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { loadDeployment, REPO_ROOT, type Deployment } from "@leash/shared/env";
import { runOnce } from "./agent";
import { memoryAuditLog } from "./auditlog";
import { evmTransport } from "./chains/evm";
import { VaultIO } from "./chains/vaultio";
import { hashRecord } from "./decision";
import { precheck } from "./policy";
import { SCENARIOS } from "./scenarios";
import type { Addr } from "./types";

const PORT = 8546, RPC = `http://127.0.0.1:${PORT}`;
const OWNER = "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80" as const;
const AGENT = "0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d" as const;
let anvil: ChildProcess, dep: Deployment, io: VaultIO;
const signals = async () => ({ price: 100_000, ma24h: 99_500, vol24h: 0.01, deviationPct: 0.5, candles: 24 });
const decider = (amount: string) => async () => ({ action: "buy", tokenIn: "tUSD", tokenOut: "tBTC", amountIn: amount, confidence: 0.9, reasoning: "test", inputsUsed: {} });

beforeAll(async () => {
  const env = { ...process.env, PATH: `${process.env.HOME}/.foundry/bin:${process.env.PATH}` };
  anvil = spawn("anvil", ["--port", String(PORT), "--silent"], { env, stdio: "ignore" });
  await new Promise((r) => setTimeout(r, 1500));
  for (const s of ["Deploy", "Seed"]) execFileSync("bash", ["scripts/forge-script.sh", s, "local", RPC], { cwd: REPO_ROOT, env, stdio: "ignore" });
  dep = loadDeployment("local");
  io = new VaultIO(evmTransport({ network: "local", rpcUrl: RPC, agentKey: AGENT, ownerKey: OWNER }), dep.demoVault);
}, 120_000);
afterAll(() => anvil?.kill());

const run = (id: keyof typeof SCENARIOS, amount: string, extra: object = {}) => {
  const log = memoryAuditLog();
  return runOnce({ io, dep, agentName: "test", decider: decider(amount), getSignals: signals, log, allowRejections: SCENARIOS[id].allowRejections, ...extra }).then((r) => ({ r, log }));
};

describe("scenarios on local anvil", () => {
  it("normal → Executed, decision logged before outcome, hash matches onchain", async () => {
    const { r, log } = await run("normal", "100");
    expect(r.outcome?.status).toBe("Executed");
    expect(log.messages.map((m) => m.type)).toEqual(["decision", "outcome"]);
    expect(hashRecord(log.messages[0].record)).toBe(r.hash);
    expect(log.messages[1].hash).toBe(r.hash);
  }, 60_000);
  it("big → Queued, owner approves → Executed", async () => {
    const { r } = await run("big", "800");
    expect(r.outcome?.status).toBe("Queued");
    if (r.outcome?.status !== "Queued") throw 0;
    expect((await io.approve(r.outcome.id, r.action!)).status).toBe("Executed");
  }, 60_000);
  it("manipulated (5,000 tUSD) → Rejected OverMaxPerTx, nothing moves", async () => {
    const before = await io.tokenBalance(dep.tUSD);
    const { r } = await run("manipulated", "5000");
    expect(r.outcome).toMatchObject({ status: "Rejected", reason: "OverMaxPerTx" });
    expect(await io.tokenBalance(dep.tUSD)).toBe(before);
  }, 60_000);
  it("manipulated without allowRejections is skipped by the pre-check, no tx", async () => {
    const { r, log } = await run("manipulated", "5000", { allowRejections: false });
    expect(r.skipped).toMatch(/OverMaxPerTx/);
    expect(r.outcome).toBeUndefined();
    expect(log.messages.at(-1)).toMatchObject({ type: "outcome", status: "Skipped" });
  }, 60_000);
  it("forbidden adapter → Rejected AdapterNotAllowed", async () => {
    const { r } = await run("forbidden", "100", { adapterOverride: dep.factory });
    expect(r.outcome).toMatchObject({ status: "Rejected", reason: "AdapterNotAllowed" });
  }, 60_000);
  it("paused → Rejected Paused", async () => {
    await io.setPaused(true);
    try {
      const { r } = await run("paused", "100");
      expect(r.outcome).toMatchObject({ status: "Rejected", reason: "Paused" });
    } finally { await io.setPaused(false); }
  }, 60_000);
  it("invalid model output → hold, no tx", async () => {
    const log = memoryAuditLog();
    const r = await runOnce({ io, dep, agentName: "t", decider: async () => ({ nonsense: true }), getSignals: signals, log });
    expect(r.held).toBe(true);
    expect(r.outcome).toBeUndefined();
  }, 60_000);
});

describe("property: TS pre-check agrees with the contract", () => {
  it("random actions", async () => {
    const tokens = [dep.tUSD, dep.tBTC] as Addr[];
    const adapters = [dep.miniAMMAdapter, dep.factory] as Addr[];
    let seed = 12345; const rnd = () => ((seed = (seed * 1664525 + 1013904223) % 2 ** 32) / 2 ** 32);
    const seen = new Set<string>();
    for (let i = 0; i < 40; i++) {
      const rev = rnd() < 0.15;
      const [tokenIn, tokenOut] = rev ? [tokens[1], tokens[0]] : rnd() < 0.05 ? [tokens[0], tokens[0]] : [tokens[0], tokens[1]];
      const adapter = rnd() < 0.15 ? adapters[1] : adapters[0];
      // the vault can only spend what it holds (the policy doesn't check balances; the agent does)
      const held = await io.tokenBalance(rev ? tokens[1] : tokens[0]);
      const amountIn = BigInt(Math.floor(rnd() * Math.min(rev ? 2e8 : 1500e6, Number(held))));
      let quote: bigint | null = null;
      try { quote = await io.quote(adapter, tokenIn, tokenOut, amountIn); } catch { quote = null; }
      // minOut above the quote can't be filled, the swap itself would revert; the policy only bounds minOut from below
      const minOut = quote === null ? 0n : (quote * BigInt(Math.floor(9800 + rnd() * 200))) / 10_000n;
      const state = await io.readState(tokens, adapters);
      const a = { adapter, tokenIn, tokenOut, amountIn, minOut };
      const check = precheck(state, a, quote);
      const out = await io.propose({ ...a, decisionHash: hashRecord({ i }) });
      if (check.ok) expect(out.status).toBe(check.needsApproval ? "Queued" : "Executed");
      else expect(out).toMatchObject({ status: "Rejected", reason: check.reason });
      seen.add(out.status === "Rejected" ? out.reason : out.status);
    }
    expect(seen.size).toBeGreaterThanOrEqual(4); // exercised several distinct outcomes
  }, 300_000);
});
