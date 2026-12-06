import fs from "node:fs";
import path from "node:path";
import type { Abi } from "viem";

const OUT = path.resolve(import.meta.dirname, "../../../contracts/out");

/** Loads abi + creation bytecode of a contract built by `forge build`. */
export function artifact(name: string): { abi: Abi; bytecode: `0x${string}` } {
  const j = JSON.parse(fs.readFileSync(path.join(OUT, `${name}.sol`, `${name}.json`), "utf8"));
  return { abi: j.abi, bytecode: j.bytecode.object };
}
