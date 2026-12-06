// Deploys + seeds Leash on Tachi signet (same layout as contracts/script/Deploy + Seed). Resumable:
// addresses are written to deployments/tachi-signet.json after every step and skipped on rerun.
// usage: pnpm --filter @leash/tachi deploy
import fs from "node:fs";
import path from "node:path";
import { decodeEventLog, encodeDeployData, encodeFunctionData, maxUint256, type Abi } from "viem";
import { artifact } from "./artifacts";
import { call, deploy, tachiAccount } from "./client";

const file = path.resolve(import.meta.dirname, "../../../deployments/tachi-signet.json");
const dep: Record<string, any> = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : { chainId: 1413695561 };
const save = () => fs.writeFileSync(file, JSON.stringify(dep, null, 2) + "\n");

const owner = tachiAccount("deployer").address;
const agent = tachiAccount("agent").address;

async function deployOnce(key: string, name: string, args: unknown[] = []) {
  if (dep[key]) return dep[key] as `0x${string}`;
  const { abi, bytecode } = artifact(name);
  const r = await deploy("deployer", encodeDeployData({ abi, bytecode, args } as any));
  if (r.receipt.status !== 1) throw new Error(`${name} deploy failed: ${r.receipt.error}`);
  dep[key] = r.receipt.contract_address;
  save();
  console.log(`deployed ${name} -> ${dep[key]} gas ${r.receipt.gas_used} tx ${r.hash}`);
  return dep[key] as `0x${string}`;
}

async function send(label: string, to: `0x${string}`, abi: Abi, fn: string, args: unknown[]) {
  const r = await call("deployer", to, encodeFunctionData({ abi, functionName: fn, args } as any));
  if (r.receipt.status !== 1) throw new Error(`${label} failed: ${r.receipt.error}`);
  console.log(`${label} gas ${r.receipt.gas_used} tx ${r.hash}`);
  return r.receipt;
}

const token = artifact("TestToken");
const usd = await deployOnce("tUSD", "TestToken", ["Leash USD", "tUSD", 6]);
const btc = await deployOnce("tBTC", "TestToken", ["Leash BTC", "tBTC", 8]);
const amm = await deployOnce("miniAMM", "MiniAMM", [usd, btc]);
const adapter = await deployOnce("miniAMMAdapter", "MiniAMMAdapter", [amm]);
const vaultImpl = await deployOnce("vaultImpl", "LeashVault");
const policyImpl = await deployOnce("policyImpl", "LeashPolicy");
const factory = await deployOnce("factory", "LeashFactory", [vaultImpl, policyImpl]);

if (!dep.seeded) {
  const ammA = artifact("MiniAMM");
  await send("mint tUSD", usd, token.abi, "mint", [owner, 1_000_000n * 10n ** 6n + 10_000n * 10n ** 6n]);
  await send("mint tBTC", btc, token.abi, "mint", [owner, 10n * 10n ** 8n]);
  await send("approve tUSD", usd, token.abi, "approve", [amm, maxUint256]);
  await send("approve tBTC", btc, token.abi, "approve", [amm, maxUint256]);
  await send("addLiquidity", amm, ammA.abi, "addLiquidity", [1_000_000n * 10n ** 6n, 10n * 10n ** 8n]);
  dep.seeded = true;
  save();
}

if (!dep.demoVault) {
  const f = artifact("LeashFactory");
  const limits = [
    { maxPerTx: 1_000n * 10n ** 6n, dailyCap: 2_000n * 10n ** 6n, approvalThreshold: 500n * 10n ** 6n, allowed: true },
    { maxPerTx: 10n ** 8n, dailyCap: 10n ** 8n, approvalThreshold: 10n ** 8n, allowed: true },
  ];
  const rc = await send("createVault", factory, f.abi, "createVault", [owner, agent, [usd, btc], limits, [adapter], 100, 0, 86400]);
  const log = rc.logs.map((l) => {
    try { return decodeEventLog({ abi: f.abi, data: l.data as `0x${string}`, topics: l.topics as any }); } catch { return null; }
  }).find((e) => e?.eventName === "VaultCreated")!;
  const a = (log as any).args;
  dep.demoVault = a.vault; dep.demoPolicy = a.policy; dep.demoOwner = owner; dep.demoAgent = agent;
  save();
  await send("fund vault", usd, token.abi, "transfer", [dep.demoVault, 10_000n * 10n ** 6n]);
}
console.log("done", JSON.stringify(dep, null, 2));
