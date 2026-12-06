// Owner CLI: pnpm --filter @leash/agent owner <list|approve|deny|pause|unpause> [--id N] [--network hedera-testnet|tachi-signet|local]
// Needed on Tachi, where no browser EVM wallet can sign (Schnorr/VTXO transactions). Reads queued actions from vault events.
import { decodeEventLog } from "viem";
import { leashVaultAbi } from "@leash/shared";
import { loadDeployment } from "@leash/shared/env";
import { setup, type Network } from "./setup";
import type { Action } from "./types";

const args = process.argv.slice(2);
const cmd = args[0];
const opt = (n: string, d: string) => (args.includes(`--${n}`) ? args[args.indexOf(`--${n}`) + 1] : d);
const network = opt("network", "hedera-testnet") as Network;
const { io } = setup(network);

type Raw = { topics: `0x${string}`[]; data: `0x${string}` };

async function vaultLogs(): Promise<Raw[]> {
  const dep = loadDeployment(network);
  if (network === "tachi-signet") {
    const base = "https://rpc-signet.tachibtc.com";
    const tip = Number(((await (await fetch(`${base}/tachi_status`)).json()) as any).result.sync_info.latest_block_height);
    const out: Raw[] = [];
    for (let from = Number(dep.fromBlock ?? 0); from <= tip; from += 2000) {
      const r: any = await (await fetch(`${base}/tachi_evmLogs?address=${io.vault}&from_height=${from}&to_height=${Math.min(tip, from + 1999)}`)).json();
      out.push(...(r.logs ?? []));
    }
    return out;
  }
  if (network === "hedera-testnet") {
    const out: Raw[] = [];
    let url: string | null = `/api/v1/contracts/${io.vault}/results/logs?order=asc&limit=100`;
    while (url) { const j: any = await (await fetch(`https://testnet.mirrornode.hedera.com${url}`)).json(); out.push(...j.logs); url = j.links?.next ?? null; }
    return out;
  }
  throw new Error("list/approve/deny need an indexed chain; use cast on local");
}

/** Queued actions that are still open (not approved or denied), with the full Action from the ActionQueued event. */
async function openQueued(): Promise<{ id: bigint; action: Action }[]> {
  const queued = new Map<string, Action>(), done = new Set<string>();
  for (const l of await vaultLogs()) {
    let e: any;
    try { e = decodeEventLog({ abi: leashVaultAbi, data: l.data, topics: l.topics as any }); } catch { continue; }
    if (e.eventName === "ActionQueued") queued.set(String(e.args.id), e.args.action);
    if (e.eventName === "ActionApproved" || e.eventName === "ActionDenied") done.add(String(e.args.id));
  }
  return [...queued].filter(([id]) => !done.has(id)).map(([id, action]) => ({ id: BigInt(id), action }));
}

if (cmd === "list") {
  for (const q of await openQueued()) console.log(`#${q.id}  ${q.action.amountIn} units of ${q.action.tokenIn}  hash ${q.action.decisionHash.slice(0, 14)}…`);
} else if (cmd === "approve" || cmd === "deny") {
  const open = await openQueued();
  const want = args.includes("--id") ? BigInt(opt("id", "0")) : open[0]?.id;
  const q = open.find((x) => x.id === want);
  if (!q) throw new Error(`no open queued action${want !== undefined ? ` with id ${want}` : ""}`);
  const out = cmd === "approve" ? await io.approve(q.id, q.action) : await io.deny(q.id, q.action);
  console.log(`${cmd} #${q.id}: ${out.status} ${io.txUrl(out.txHash)}`);
} else if (cmd === "pause" || cmd === "unpause") {
  console.log(`${cmd}:`, io.txUrl(await io.setPaused(cmd === "pause")));
} else {
  console.error("usage: owner <list|approve|deny|pause|unpause> [--id N] [--network ...]");
  process.exit(1);
}
process.exit(0);
