// Chain-agnostic vault client. A Transport knows how to read/send on one chain (viem for EVM chains, Tachi SDK for Tachi);
// everything else (ABI encoding, event decoding, policy reads) is shared.
import { decodeFunctionResult, encodeFunctionData, parseEventLogs, type Abi } from "viem";
import { leashPolicyAbi, leashVaultAbi, miniAMMAdapterAbi, testTokenAbi } from "@leash/shared";
import { REASONS, type Action, type Addr, type ChainIO, type Limits, type Outcome, type PolicyState } from "../types";

export type RawLog = { address: string; data: `0x${string}`; topics: `0x${string}`[] };
export interface Transport {
  name: string;
  chainId: number;
  txUrl(hash: string): string;
  /** latest block timestamp, unix seconds */
  blockTime(): Promise<number>;
  read(to: Addr, data: `0x${string}`): Promise<`0x${string}`>;
  /** sends a tx from the agent or owner key; resolves with the receipt once mined */
  send(role: "agent" | "owner", to: Addr, data: `0x${string}`): Promise<{ hash: string; ok: boolean; logs: RawLog[] }>;
}

export class VaultIO implements ChainIO {
  name: string;
  chainId: number;
  private policy?: Addr;
  constructor(private t: Transport, public vault: Addr) {
    this.name = t.name;
    this.chainId = t.chainId;
  }

  txUrl = (h: string) => this.t.txUrl(h);

  private async rd<T>(to: Addr, abi: Abi, functionName: string, args: unknown[] = []): Promise<T> {
    const data = await this.t.read(to, encodeFunctionData({ abi, functionName, args } as any));
    return decodeFunctionResult({ abi, functionName, data } as any) as T;
  }

  async policyAddress(): Promise<Addr> {
    return (this.policy ??= await this.rd<Addr>(this.vault, leashVaultAbi as Abi, "policy"));
  }

  async readState(tokens: Addr[], adapters: Addr[]): Promise<PolicyState> {
    const p = await this.policyAddress();
    const abi = leashPolicyAbi as Abi;
    const now = await this.t.blockTime();
    const day = BigInt(Math.floor(now / 86400));
    const [paused, maxSlippageBps, cooldownSec, lastActionAt] = await Promise.all([
      this.rd<boolean>(p, abi, "paused"), this.rd<number>(p, abi, "maxSlippageBps"),
      this.rd<number>(p, abi, "cooldownSec"), this.rd<bigint>(p, abi, "lastActionAt"),
    ]);
    const limits: PolicyState["limits"] = {}, spentToday: PolicyState["spentToday"] = {}, allowedAdapters: PolicyState["allowedAdapters"] = {};
    for (const tk of tokens) {
      const [maxPerTx, dailyCap, approvalThreshold, allowed] = await this.rd<[bigint, bigint, bigint, boolean]>(p, abi, "limits", [tk]);
      limits[tk.toLowerCase()] = { maxPerTx, dailyCap, approvalThreshold, allowed } satisfies Limits;
      spentToday[tk.toLowerCase()] = await this.rd<bigint>(p, abi, "spent", [tk, day]);
    }
    for (const a of adapters) allowedAdapters[a.toLowerCase()] = await this.rd<boolean>(p, abi, "allowedAdapters", [a]);
    return { now, paused, maxSlippageBps: Number(maxSlippageBps), cooldownSec: Number(cooldownSec), lastActionAt: Number(lastActionAt), limits, allowedAdapters, spentToday };
  }

  async quote(adapter: Addr, tokenIn: Addr, tokenOut: Addr, amountIn: bigint) {
    return this.rd<bigint>(adapter, miniAMMAdapterAbi as Abi, "quote", [tokenIn, tokenOut, amountIn]);
  }

  tokenBalance(token: Addr) {
    return this.rd<bigint>(token, testTokenAbi as Abi, "balanceOf", [this.vault]);
  }

  /** Decodes the vault's outcome event from a receipt. Throws if the tx failed or emitted none. */
  private decode(hash: string, ok: boolean, logs: RawLog[]): Outcome {
    if (!ok) throw new Error(`tx ${hash} reverted`);
    const evs = parseEventLogs({ abi: leashVaultAbi, logs: logs.filter((l) => l.address.toLowerCase() === this.vault.toLowerCase()) as any });
    for (const e of evs as any[]) {
      if (e.eventName === "ActionExecuted") return { status: "Executed", txHash: hash, amountOut: e.args.amountOut };
      if (e.eventName === "ActionQueued") return { status: "Queued", txHash: hash, id: e.args.id };
      if (e.eventName === "ActionRejected") return { status: "Rejected", txHash: hash, reason: REASONS[Number(e.args.reason)] };
    }
    throw new Error(`tx ${hash} mined but no vault outcome event`);
  }

  async propose(a: Action): Promise<Outcome> {
    const r = await this.t.send("agent", this.vault, encodeFunctionData({ abi: leashVaultAbi, functionName: "propose", args: [a] }));
    return this.decode(r.hash, r.ok, r.logs);
  }

  // ── owner actions (used by demo scenarios; the dashboard does the same from the owner's wallet)
  async approve(id: bigint, a: Action): Promise<Outcome> {
    const r = await this.t.send("owner", this.vault, encodeFunctionData({ abi: leashVaultAbi, functionName: "approve", args: [id, a] }));
    return this.decode(r.hash, r.ok, r.logs);
  }

  async deny(id: bigint, a: Action): Promise<{ status: "Denied"; txHash: string }> {
    const r = await this.t.send("owner", this.vault, encodeFunctionData({ abi: leashVaultAbi, functionName: "deny", args: [id, a] }));
    if (!r.ok) throw new Error(`deny ${id} reverted`);
    return { status: "Denied", txHash: r.hash };
  }

  async setPaused(paused: boolean) {
    const p = await this.policyAddress();
    const r = await this.t.send("owner", p, encodeFunctionData({ abi: leashPolicyAbi, functionName: "setPaused", args: [paused] }));
    if (!r.ok) throw new Error("setPaused reverted");
    return r.hash;
  }
}
