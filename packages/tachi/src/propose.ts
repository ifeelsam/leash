// Manual agent proposal on Tachi signet: tsx src/propose.ts <amountTUSD> <label>
import fs from "node:fs";
import path from "node:path";
import { decodeEventLog, decodeFunctionResult, encodeFunctionData, keccak256, toHex } from "viem";
import { artifact } from "./artifacts";
import { call, client, tachiAccount } from "./client";

const dep = JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, "../../../deployments/tachi-signet.json"), "utf8"));
const amountIn = BigInt(Math.round(Number(process.argv[2] ?? "100") * 1e6));
const label = process.argv[3] ?? "manual";
const vault = artifact("LeashVault");
const adapter = artifact("MiniAMMAdapter");

const q = await client.evmCall({
  from: tachiAccount("agent").address, to: dep.miniAMMAdapter,
  data: encodeFunctionData({ abi: adapter.abi, functionName: "quote", args: [dep.tUSD, dep.tBTC, amountIn] }),
});
const quote = decodeFunctionResult({ abi: adapter.abi, functionName: "quote", data: q.return_data as `0x${string}` }) as bigint;
const action = {
  adapter: dep.miniAMMAdapter, tokenIn: dep.tUSD, tokenOut: dep.tBTC, amountIn,
  minOut: (quote * 99n) / 100n, decisionHash: keccak256(toHex(label)),
};
const r = await call("agent", dep.demoVault, encodeFunctionData({ abi: vault.abi, functionName: "propose", args: [action] }));
const events = r.receipt.logs.flatMap((l) => {
  try { const e = decodeEventLog({ abi: vault.abi, data: l.data as `0x${string}`, topics: l.topics as any }); return [e]; } catch { return []; }
});
console.log(JSON.stringify({ evmStatus: r.receipt.status, gas: r.receipt.gas_used, explorer: `https://signet.tachibtcscan.com/tx/${r.hash}`, hash: r.hash,
  events: events.map((e: any) => ({ name: e.eventName, args: e.args })) }, (_, v) => (typeof v === "bigint" ? v.toString() : v), 2));
