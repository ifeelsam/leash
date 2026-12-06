// Thin Tachi EVM client: Tachi txs spend VTXOs and use BIP-340 Schnorr, so viem can't send them.
import { schnorr } from "@noble/curves/secp256k1.js";
import {
  TachiClient, buildCallTx, buildDeployTx, evmAddressFromPubKey, evmTxHash, maxGasFeeSats, signEVMTx,
  type EVMTx,
} from "@tachibtc/tachi-sdk-ts";
import { Keystore, getNetwork } from "@tachibtc/taurus-wallet-aggregator";
import { ROLE_ACCOUNT, TACHI_URL, loadEnv, type Role } from "./env";

loadEnv();
export const client = new TachiClient({ baseUrl: TACHI_URL });
const hex = (b: Uint8Array) => Buffer.from(b).toString("hex");

export function tachiAccount(role: Role) {
  const ks = Keystore.fromMnemonic(process.env.TACHI_MNEMONIC!, "", getNetwork("signet"), "p2wpkh", ROLE_ACCOUNT[role]);
  const node = ks.signerFor(false, 0);
  const priv = Uint8Array.from(node.privateKey!);
  const pubKey = hex(node.publicKey.subarray(1, 33)); // x-only
  return { priv, pubKey, address: evmAddressFromPubKey(pubKey) as `0x${string}` };
}

type Build = (c: { inputs: string[]; outputs: { owner: string; amount: bigint }[]; pubKey: string; nonce: bigint; gasLimit: bigint; gasPrice: bigint }) => EVMTx;

async function submit(role: Role, gasLimit: bigint, build: Build) {
  const { priv, pubKey } = tachiAccount(role);
  const vtxos = (await client.getAddressVtxos(pubKey)).vtxos.filter((v) => !v.spent && !v.locked);
  if (!vtxos.length) throw new Error(`${role}: no spendable VTXOs`);
  const total = vtxos.reduce((s, v) => s + BigInt(v.amount), 0n);
  const nonce = await client.getEvmNonce(pubKey);
  const base = { inputs: vtxos.map((v) => v.id), pubKey, nonce, gasLimit, gasPrice: 1n };
  const fee = maxGasFeeSats(base);
  if (fee > total) throw new Error(`${role}: need ${fee} sats for gas limit ${gasLimit}, have ${total}`);
  const unsigned = build({ ...base, outputs: [{ owner: pubKey, amount: total - fee }] });
  const tx = await signEVMTx(unsigned, (h) => schnorr.sign(h, priv));
  const res: any = await client.sendEvmTx(tx);
  const code = res?.result?.code ?? res?.code ?? 0;
  if (code !== 0) throw new Error(`broadcast rejected: ${JSON.stringify(res).slice(0, 300)}`);
  const hash = await evmTxHash(tx);
  for (let i = 0; i < 120; i++) {
    try {
      const receipt = await client.getEvmReceipt(hash);
      return { hash, receipt };
    } catch { await new Promise((r) => setTimeout(r, 3000)); }
  }
  throw new Error(`no receipt for ${hash}`);
}

const limitFrom = (gasUsed: number) => BigInt(Math.min(1_000_000, Math.ceil(gasUsed * 1.2)));

export async function deploy(role: Role, initCode: `0x${string}`) {
  const { address } = tachiAccount(role);
  const est = await client.evmCall({ from: address, data: initCode });
  if (est.status !== 1) throw new Error(`deploy simulation failed: ${est.error}`);
  const out = await submit(role, limitFrom(est.gas_used), (c) => buildDeployTx({ ...c, initCode }));
  return { ...out, estimatedGas: est.gas_used };
}

export async function call(role: Role, to: `0x${string}`, data: `0x${string}`) {
  const { address } = tachiAccount(role);
  const est = await client.evmCall({ from: address, to, data });
  if (est.status !== 1) throw new Error(`call simulation failed: ${est.error}`);
  return submit(role, limitFrom(est.gas_used), (c) => buildCallTx({ ...c, to, data }));
}
