// Tachi transport: txs spend VTXOs and use BIP-340 Schnorr, so viem can't send them. Reads use the node's evmCall.
import { call, client, tachiAccount } from "@leash/tachi/client";
import type { Transport } from "./vaultio";

export const TACHI_EXPLORER = "https://signet.tachibtcscan.com";

export function tachiTransport(): Transport {
  const role = { agent: "agent", owner: "deployer" } as const;
  return {
    name: "Tachi Signet",
    chainId: 1413695561,
    txUrl: (h) => `${TACHI_EXPLORER}/tx/${h}`,
    blockTime: async () => Math.floor(Date.now() / 1000), // Tachi has no standard block query we rely on; wall clock is within seconds
    read: async (to, data) => {
      const r = await client.evmCall({ from: tachiAccount("agent").address, to, data });
      if (r.status !== 1) throw new Error(`tachi read failed: ${r.error}`);
      return r.return_data as `0x${string}`;
    },
    send: async (who, to, data) => {
      const r = await call(role[who], to, data);
      return { hash: r.hash, ok: Number(r.receipt.status) === 1, logs: r.receipt.logs.map((l: any) => ({ address: l.address, data: l.data, topics: l.topics })) };
    },
  };
}
