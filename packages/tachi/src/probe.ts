// Deploys one TestToken from the deployer to measure real Tachi deploy cost.
import fs from "node:fs";
import { encodeDeployData } from "viem";
import { deploy, tachiAccount } from "./client";

const art = JSON.parse(fs.readFileSync("../../contracts/out/TestToken.sol/TestToken.json", "utf8"));
const initCode = encodeDeployData({ abi: art.abi, bytecode: art.bytecode.object, args: ["Leash USD", "tUSD", 6] });
console.log("deployer", tachiAccount("deployer").address, "initcode bytes", (initCode.length - 2) / 2, "runtime bytes", (art.deployedBytecode.object.length - 2) / 2);
const r = await deploy("deployer", initCode);
console.log("estimated gas", r.estimatedGas, "used", r.receipt.gas_used, "status", r.receipt.status, "contract", r.receipt.contract_address, "tx", r.hash, r.receipt.error ?? "");
