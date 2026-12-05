// Verified facts only. Sources: docs/research.md
import { defineChain } from "viem";

export const hederaTestnet = defineChain({
  id: 296,
  name: "Hedera Testnet",
  // JSON-RPC value/balance use 18 decimals (weibar); msg.value in-EVM is tinybar (8 dec)
  nativeCurrency: { name: "HBAR", symbol: "HBAR", decimals: 18 },
  rpcUrls: { default: { http: ["https://testnet.hashio.io/api"] } },
  blockExplorers: { default: { name: "HashScan", url: "https://hashscan.io/testnet" } },
});

// Tachi is NOT standard JSON-RPC (VTXO txs, Schnorr). Config only; use the Tachi SDK to send.
export const tachiSignet = {
  id: 1413695561, // 0x54434849
  name: "Tachi Signet",
  rpcUrl: "https://rpc-signet.tachibtc.com",
  explorerUrl: "https://signet.tachibtcscan.com",
} as const;

export const sepolia = { id: 11155111 } as const;

/** ENSIP-11 coin type for an EVM chain id. */
export const ensCoinType = (chainId: number) => (0x80000000 | chainId) >>> 0;
