// viem transport for standard EVM JSON-RPC chains (Hedera testnet via Hashio, local anvil).
import { createPublicClient, createWalletClient, defineChain, http } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { hederaTestnet } from "@leash/shared";
import type { Addr } from "../types";
import type { Transport } from "./vaultio";

export function evmTransport(opts: { network: "hedera-testnet" | "local"; rpcUrl?: string; agentKey: `0x${string}`; ownerKey: `0x${string}` }): Transport {
  const chain =
    opts.network === "hedera-testnet"
      ? hederaTestnet
      : defineChain({ id: 31337, name: "Anvil", nativeCurrency: { name: "ETH", symbol: "ETH", decimals: 18 }, rpcUrls: { default: { http: [opts.rpcUrl ?? "http://127.0.0.1:8545"] } } });
  const transport = http(opts.rpcUrl ?? chain.rpcUrls.default.http[0]);
  const pub = createPublicClient({ chain, transport });
  const wallets = {
    agent: createWalletClient({ chain, transport, account: privateKeyToAccount(opts.agentKey) }),
    owner: createWalletClient({ chain, transport, account: privateKeyToAccount(opts.ownerKey) }),
  };
  return {
    name: chain.name,
    chainId: chain.id,
    txUrl: (h) => (opts.network === "hedera-testnet" ? `https://hashscan.io/testnet/transaction/${h}` : h),
    blockTime: async () => Number((await pub.getBlock()).timestamp),
    read: async (to, data) => (await pub.call({ to, data })).data ?? "0x",
    send: async (role, to, data) => {
      const w = wallets[role];
      const estimate = await pub.estimateGas({ account: w.account, to, data });
      // Hedera charges for gas; keep the buffer small. Legacy tx type (Hashio).
      const hash = await w.sendTransaction({ to, data, type: "legacy", gas: (estimate * 125n) / 100n, gasPrice: await pub.getGasPrice() });
      const r = await pub.waitForTransactionReceipt({ hash, timeout: 120_000 });
      return { hash, ok: r.status === "success", logs: r.logs.map((l) => ({ address: l.address, data: l.data, topics: l.topics as any })) };
    },
  };
}
export type { Addr };
