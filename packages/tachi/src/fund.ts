// Turns L1 signet sats at the role's p2wpkh address into a spendable Tachi VTXO.
// usage: pnpm --filter @leash/tachi fund <deployer|agent> <amountSats>
// Steps: createVault -> depositToVault (L1) -> DEPOSIT TachiTx -> wait for VTXO. State lives in .tachi-<role>.json (git-ignored) so reruns resume.
import fs from "node:fs";
import {
  BitcoinCoreRpcClient, Keystore, WalletAggregator, getNetwork,
} from "@tachibtc/taurus-wallet-aggregator";
import {
  broadcastTachiTx, buildTachiTxDeposit, createVault, depositToVault, normalizeTaprootSigner,
  signTachiTx, vtxoIdFromDeposit, waitForVtxoCommit,
} from "@tachibtc/taurus-vault-core";
import { ROLE_ACCOUNT, TACHI_URL, loadEnv, type Role } from "./env";

loadEnv();
const role = process.argv[2] as Role;
const amountSats = BigInt(process.argv[3] ?? "0");
if (!(role in ROLE_ACCOUNT) || amountSats <= 0n) throw new Error("usage: fund <deployer|agent> <amountSats>");
const mnemonic = process.env.TACHI_MNEMONIC!;
const account = ROLE_ACCOUNT[role];
const stateFile = `.tachi-${role}.json`;
const state: { depositTxid?: string; vtxoId?: string } = fs.existsSync(stateFile) ? JSON.parse(fs.readFileSync(stateFile, "utf8")) : {};
const save = () => fs.writeFileSync(stateFile, JSON.stringify(state, null, 2));

const rpc = new BitcoinCoreRpcClient({ url: `${TACHI_URL}/` });
const aggregator = WalletAggregator.fromMnemonic(mnemonic, { network: "signet", rpc });
const userWallet = aggregator.addAccount({ addressType: "p2wpkh", account });
const signer = normalizeTaprootSigner(
  Keystore.fromMnemonic(mnemonic, "", getNetwork("signet"), "p2wpkh", account).signerFor(false, 0) as never,
) as any;

const vault = await createVault({
  network: "signet", userWallet, validators: { endpoint: `${TACHI_URL}/tachi_validators` },
});
console.log("vault p2tr address", (vault.p2tr as any).address);

if (!state.depositTxid) {
  await userWallet.sync();
  const res = await depositToVault({ vault, userWallet, rpc, amountSats, feeRateSatVb: 2 });
  state.depositTxid = res.txid;
  save();
  console.log("L1 deposit broadcast", res.txid, "fee", res.feeSats.toString());
}

if (!state.vtxoId) {
  const draft = buildTachiTxDeposit({ userXOnly: Buffer.from(signer.publicKey).subarray(-32), amountSats, nonce: 0n, feeSats: 2n });
  const tx = await signTachiTx(draft, signer);
  const r = await broadcastTachiTx(tx, { url: `${TACHI_URL}/tachi_txBroadcastSync` });
  console.log("ledger DEPOSIT broadcast", JSON.stringify(r, (_, v) => (typeof v === "bigint" ? v.toString() : v)).slice(0, 300));
  state.vtxoId = vtxoIdFromDeposit(tx, 0).toString("hex");
  save();
}

await waitForVtxoCommit(Buffer.from(state.vtxoId!, "hex"), {
  baseUrl: TACHI_URL, overallTimeoutMs: 25 * 60_000, pollIntervalMs: 5_000,
});
console.log("VTXO committed", state.vtxoId);
