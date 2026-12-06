// Everything about an agent is resolved from its ENS name on Sepolia. Nothing about an agent is hard-coded here.
import { createPublicClient, http } from "viem";
import { sepolia } from "viem/chains";
import { ensCoinType, hederaTestnet, tachiSignet } from "@leash/shared";
import type { ChainCfg } from "./chains";

export const ensClient = createPublicClient({ chain: sepolia, transport: http(process.env.NEXT_PUBLIC_SEPOLIA_RPC || undefined) });

export type AgentProfile = {
  name: string;
  description?: string;
  addresses: { label: string; coinType: number; address?: string }[];
  chains: ChainCfg[]; // from leash.chains
  policy?: Record<string, string | number>; // leash.policy (published by the owner; compared to the vault)
  hcsTopic?: string; // leash.hcs
  status?: string; // leash.status (written by the agent)
};

const text = (name: string, key: string) => ensClient.getEnsText({ name, key }).catch(() => null);

export async function resolveAgent(name: string): Promise<AgentProfile> {
  const [description, chainsRaw, policyRaw, hcs, status] = await Promise.all(
    ["agent-context", "leash.chains", "leash.policy", "leash.hcs", "leash.status"].map((k) => text(name, k)),
  );
  if (!chainsRaw) throw new Error(`${name} has no leash.chains record. Is it a Leash agent?`);
  const parsed = JSON.parse(chainsRaw) as Record<string, { vault: `0x${string}`; from?: number }>;
  const chains: ChainCfg[] = Object.entries(parsed).map(([id, v]) => ({ chainId: Number(id), vault: v.vault, fromBlock: v.from }));
  const coins = [
    { label: "Ethereum", coinType: 60 },
    { label: "Hedera", coinType: ensCoinType(hederaTestnet.id) },
    { label: "Tachi", coinType: ensCoinType(tachiSignet.id) },
  ];
  const addresses = await Promise.all(
    coins.map(async (c) => ({ ...c, address: (await ensClient.getEnsAddress({ name, coinType: BigInt(c.coinType) }).catch(() => null)) ?? undefined })),
  );
  return {
    name, description: description ?? undefined, addresses, chains,
    policy: policyRaw ? JSON.parse(policyRaw) : undefined,
    hcsTopic: hcs ?? undefined, status: status ?? undefined,
  };
}
