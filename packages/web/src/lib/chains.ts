// A ChainView hides the difference between Hedera (standard JSON-RPC + mirror node) and Tachi (its own HTTP API).
import { decodeEventLog, decodeFunctionResult, encodeFunctionData, type Abi } from "viem";
import { formatUnits } from "viem";
import { leashPolicyAbi, leashVaultAbi, testTokenAbi, hederaTestnet, tachiSignet } from "@leash/shared";
import { hederaClient, mirrorLogs } from "./hedera";
import { tachiCall, tachiLogs, tachiReceipt } from "./tachi";

export type ChainCfg = { chainId: number; vault: `0x${string}`; fromBlock?: number };

export type Activity = {
  chainId: number;
  chainName: string;
  kind: "Executed" | "Queued" | "Rejected" | "Approved" | "Denied";
  decisionHash: `0x${string}`;
  tx: string;
  time: number; // unix seconds
  reason?: string;
  id?: bigint;
  action?: { adapter: `0x${string}`; tokenIn: `0x${string}`; tokenOut: `0x${string}`; amountIn: bigint; minOut: bigint; decisionHash: `0x${string}` };
  amountIn?: bigint;
  amountOut?: bigint;
};

export const REASONS = ["Paused", "AdapterNotAllowed", "TokenNotAllowed", "ZeroAmount", "OverMaxPerTx", "OverDailyCap", "Cooldown", "Slippage"];

export const chainName = (id: number) => (id === hederaTestnet.id ? "Hedera" : id === tachiSignet.id ? "Tachi" : `chain ${id}`);
export const txUrl = (chainId: number, tx: string) =>
  chainId === hederaTestnet.id ? `https://hashscan.io/testnet/transaction/${tx}` : `${tachiSignet.explorerUrl}/tx/${tx.replace(/^0x/, "")}`;
export const addrUrl = (chainId: number, a: string) => (chainId === hederaTestnet.id ? `https://hashscan.io/testnet/contract/${a}` : `${tachiSignet.explorerUrl}/address/${a}`);

export async function readContract<T>(chainId: number, to: `0x${string}`, abi: Abi, functionName: string, args: unknown[] = []): Promise<T> {
  const data = encodeFunctionData({ abi, functionName, args } as any);
  const ret = chainId === tachiSignet.id ? await tachiCall(to, data) : ((await hederaClient.call({ to, data })).data ?? "0x");
  return decodeFunctionResult({ abi, functionName, data: ret } as any) as T;
}

type RawLog = { topics: `0x${string}`[]; data: `0x${string}`; tx: string; time: number };

async function rawLogs(c: Pick<ChainCfg, "chainId" | "fromBlock">, address: `0x${string}`): Promise<RawLog[]> {
  if (c.chainId === tachiSignet.id) {
    const logs = await tachiLogs(address, c.fromBlock ?? 0);
    const times = new Map<string, number>();
    await Promise.all([...new Set(logs.map((l) => l.tx_hash))].map(async (h) => times.set(h, (await tachiReceipt(h)).block_time)));
    return logs.map((l) => ({ topics: l.topics, data: l.data, tx: l.tx_hash, time: times.get(l.tx_hash) ?? 0 }));
  }
  return (await mirrorLogs(address)).map((l) => ({ topics: l.topics, data: l.data, tx: l.transaction_hash, time: Math.floor(Number(l.timestamp)) }));
}

/** Vault events as activity rows, newest first. */
export async function loadActivity(c: ChainCfg): Promise<Activity[]> {
  const out: Activity[] = [];
  for (const l of await rawLogs(c, c.vault)) {
    let ev: any;
    try { ev = decodeEventLog({ abi: leashVaultAbi, data: l.data, topics: l.topics as any }); } catch { continue; }
    const base = { chainId: c.chainId, chainName: chainName(c.chainId), tx: l.tx, time: l.time };
    const a = ev.args;
    if (ev.eventName === "ActionExecuted") out.push({ ...base, kind: "Executed", decisionHash: a.decisionHash, amountIn: a.amountIn, amountOut: a.amountOut });
    else if (ev.eventName === "ActionQueued") out.push({ ...base, kind: "Queued", decisionHash: a.decisionHash, id: a.id, action: a.action, amountIn: a.action.amountIn });
    else if (ev.eventName === "ActionRejected") out.push({ ...base, kind: "Rejected", decisionHash: a.decisionHash, reason: REASONS[Number(a.reason)] });
    else if (ev.eventName === "ActionApproved") out.push({ ...base, kind: "Approved", decisionHash: a.decisionHash, id: a.id });
    else if (ev.eventName === "ActionDenied") out.push({ ...base, kind: "Denied", decisionHash: a.decisionHash, id: a.id });
  }
  return out.sort((x, y) => y.time - x.time);
}

export type TokenInfo = { address: `0x${string}`; symbol: string; decimals: number; maxPerTx: bigint; dailyCap: bigint; approvalThreshold: bigint; spentToday: bigint; balance: bigint };
export type PolicyView = { policy: `0x${string}`; owner: `0x${string}`; paused: boolean; maxSlippageBps: number; cooldownSec: number; pendingTtlSec: number; tokens: TokenInfo[] };

/** Reads the live rules straight from the policy contract; the token list comes from its LimitsSet events. */
export async function loadPolicy(c: ChainCfg): Promise<PolicyView> {
  const rd = <T,>(to: `0x${string}`, abi: Abi, fn: string, args: unknown[] = []) => readContract<T>(c.chainId, to, abi, fn, args);
  const policy = await rd<`0x${string}`>(c.vault, leashVaultAbi as Abi, "policy");
  const P = leashPolicyAbi as Abi;
  const [owner, paused, maxSlippageBps, cooldownSec, pendingTtlSec] = await Promise.all(
    ["owner", "paused", "maxSlippageBps", "cooldownSec", "pendingTtlSec"].map((f) => rd<any>(policy, P, f)),
  );
  const toks = new Set<`0x${string}`>();
  for (const l of await rawLogs(c, policy)) {
    try { const e: any = decodeEventLog({ abi: leashPolicyAbi, data: l.data, topics: l.topics as any }); if (e.eventName === "LimitsSet") toks.add(e.args.token); } catch {}
  }
  const day = BigInt(Math.floor(Date.now() / 86_400_000));
  const tokens = await Promise.all([...toks].map(async (address) => {
    const T = testTokenAbi as Abi;
    const [lim, spentToday, balance, symbol, decimals] = await Promise.all([
      rd<[bigint, bigint, bigint, boolean]>(policy, P, "limits", [address]), rd<bigint>(policy, P, "spent", [address, day]),
      rd<bigint>(address, T, "balanceOf", [c.vault]), rd<string>(address, T, "symbol"), rd<number>(address, T, "decimals"),
    ]);
    return { address, symbol, decimals: Number(decimals), maxPerTx: lim[0], dailyCap: lim[1], approvalThreshold: lim[2], spentToday, balance } satisfies TokenInfo;
  }));
  return { policy, owner, paused, maxSlippageBps: Number(maxSlippageBps), cooldownSec: Number(cooldownSec), pendingTtlSec: Number(pendingTtlSec), tokens };
}

export const fmt = (v: bigint, decimals: number, dp = 4) => {
  const n = Number(formatUnits(v, decimals));
  return n.toLocaleString("en-US", { maximumFractionDigits: n >= 1 ? 2 : dp });
};
