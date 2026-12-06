import { createPublicClient, http } from "viem";
import { hederaTestnet } from "@leash/shared";

export const MIRROR = "https://testnet.mirrornode.hedera.com";
export const hederaClient = createPublicClient({ chain: hederaTestnet, transport: http() });

export type MirrorLog = { address: string; data: `0x${string}`; topics: `0x${string}`[]; timestamp: string; transaction_hash: string };

/** All logs a contract emitted, via the mirror node (no block-range limits like JSON-RPC). */
export async function mirrorLogs(address: string): Promise<MirrorLog[]> {
  const out: MirrorLog[] = [];
  let url: string | null = `/api/v1/contracts/${address}/results/logs?order=asc&limit=100`;
  while (url) {
    const r: Response = await fetch(MIRROR + url);
    if (!r.ok) throw new Error(`mirror ${r.status}`);
    const j: any = await r.json();
    out.push(...j.logs);
    url = j.links?.next ?? null;
  }
  return out;
}
