// Owner actions from a browser wallet. Hedera only: Tachi txs spend VTXOs and use Schnorr, so no EVM wallet can sign them.
import { createWalletClient, custom, encodeFunctionData } from "viem";
import { hederaTestnet, leashPolicyAbi, leashVaultAbi } from "@leash/shared";
import type { Activity } from "./chains";

declare global { interface Window { ethereum?: any } }

export async function connectOwner(): Promise<`0x${string}`> {
  if (!window.ethereum) throw new Error("No wallet found. Install an EVM wallet (e.g. MetaMask) to use owner controls.");
  const [account] = await window.ethereum.request({ method: "eth_requestAccounts" });
  try {
    await window.ethereum.request({ method: "wallet_switchEthereumChain", params: [{ chainId: `0x${hederaTestnet.id.toString(16)}` }] });
  } catch {
    await window.ethereum.request({
      method: "wallet_addEthereumChain",
      params: [{ chainId: `0x${hederaTestnet.id.toString(16)}`, chainName: hederaTestnet.name, nativeCurrency: hederaTestnet.nativeCurrency, rpcUrls: hederaTestnet.rpcUrls.default.http, blockExplorerUrls: ["https://hashscan.io/testnet"] }],
    });
  }
  return account;
}

const wallet = (account: `0x${string}`) => createWalletClient({ account, chain: hederaTestnet, transport: custom(window.ethereum) });

export async function send(account: `0x${string}`, to: `0x${string}`, data: `0x${string}`) {
  // legacy tx type: Hashio does not accept EIP-1559 fee fields reliably
  return wallet(account).sendTransaction({ to, data, type: "legacy" } as any);
}

export const approveAction = (account: `0x${string}`, vault: `0x${string}`, a: Activity) =>
  send(account, vault, encodeFunctionData({ abi: leashVaultAbi, functionName: "approve", args: [a.id!, a.action!] }));
export const denyAction = (account: `0x${string}`, vault: `0x${string}`, a: Activity) =>
  send(account, vault, encodeFunctionData({ abi: leashVaultAbi, functionName: "deny", args: [a.id!, a.action!] }));
export const setPaused = (account: `0x${string}`, policy: `0x${string}`, paused: boolean) =>
  send(account, policy, encodeFunctionData({ abi: leashPolicyAbi, functionName: "setPaused", args: [paused] }));
