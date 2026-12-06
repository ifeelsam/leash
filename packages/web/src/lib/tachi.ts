// Tachi's node speaks its own HTTP API (CORS is open), not eth_* JSON-RPC. Read-only helpers for the dashboard.
import { tachiSignet } from "@leash/shared";

const base = tachiSignet.rpcUrl;
const get = async <T,>(path: string, q: Record<string, string | number> = {}): Promise<T> => {
  const res = await fetch(`${base}/${path}?${new URLSearchParams(Object.entries(q).map(([k, v]) => [k, String(v)]))}`);
  if (!res.ok) throw new Error(`tachi ${path}: ${res.status} ${await res.text()}`);
  return res.json();
};

export async function tachiCall(to: string, data: string, from = "0x0000000000000000000000000000000000000001"): Promise<`0x${string}`> {
  const res = await fetch(`${base}/tachi_evmCall`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ from, to, data }) });
  const j = await res.json();
  if (j.status !== 1) throw new Error(`tachi call failed: ${j.error ?? JSON.stringify(j)}`);
  return j.return_data as `0x${string}`;
}

export const tachiTip = async (): Promise<number> => {
  const j: any = await get("tachi_status");
  return Number(j.result.sync_info.latest_block_height);
};

export type TachiLog = { address: string; topics: `0x${string}`[]; data: `0x${string}`; tx_hash: string; height: number; log_index: number };

/** Logs for one contract from `fromHeight` to the tip, paged in the node's 2000-block windows. */
export async function tachiLogs(address: string, fromHeight: number): Promise<TachiLog[]> {
  const tip = await tachiTip();
  const out: TachiLog[] = [];
  for (let from = fromHeight; from <= tip; from += 2000) {
    const r: any = await get("tachi_evmLogs", { address, from_height: from, to_height: Math.min(tip, from + 1999) });
    out.push(...(r.logs ?? []));
  }
  return out;
}

export const tachiReceipt = (hash: string) => get<{ block_time: number; status: number }>("tachi_evmReceipt", { hash });
