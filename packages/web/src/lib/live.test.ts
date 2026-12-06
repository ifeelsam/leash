// Live reads against the real deployments (network required): proves the dashboard's data layer on both chains.
import { describe, expect, it } from "vitest";
import { hederaTestnet, hashRecord, tachiSignet } from "@leash/shared";
import tachi from "../../../../deployments/tachi-signet.json";
import hedera from "../../../../deployments/hedera-testnet.json";
import { loadActivity, loadPolicy } from "./chains";

describe("live chain reads", () => {
  it("tachi: policy from the vault, executed + rejected from events", async () => {
    const c = { chainId: tachiSignet.id, vault: tachi.demoVault as `0x${string}`, fromBlock: 2097001 };
    const p = await loadPolicy(c);
    const usd = p.tokens.find((t) => t.symbol === "tUSD")!;
    expect(usd.maxPerTx).toBe(1_000_000_000n);
    expect(usd.dailyCap).toBe(2_000_000_000n);
    const a = await loadActivity(c);
    expect(a.some((x) => x.kind === "Executed" && x.tx.startsWith("e97af513"))).toBe(true);
    expect(a.some((x) => x.kind === "Rejected" && x.reason === "OverMaxPerTx")).toBe(true);
  });
  it("hedera: policy from the vault", async () => {
    const p = await loadPolicy({ chainId: hederaTestnet.id, vault: hedera.demoVault as `0x${string}` });
    expect(p.tokens.map((t) => t.symbol).sort()).toEqual(["tBTC", "tUSD"]);
    expect(p.paused).toBe(false);
  });
  it("canonical hash is stable", () => expect(hashRecord({ b: 1, a: 2 })).toBe(hashRecord({ a: 2, b: 1 })));
});
