// Node-only: loads KEY=VALUE lines from the repo's .env.local into process.env (no overwrite).
import fs from "node:fs";
import path from "node:path";

export const REPO_ROOT = path.resolve(import.meta.dirname, "../../..");

export function loadEnv() {
  const p = path.join(REPO_ROOT, ".env.local");
  if (!fs.existsSync(p)) return;
  for (const line of fs.readFileSync(p, "utf8").split("\n")) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^"(.*)"$/, "$1").replace(/\s+#.*$/, "").trim();
  }
}

export type Deployment = {
  chainId: number;
  tUSD: `0x${string}`;
  tBTC: `0x${string}`;
  miniAMM: `0x${string}`;
  miniAMMAdapter: `0x${string}`;
  factory: `0x${string}`;
  lens?: `0x${string}`;
  demoVault: `0x${string}`;
  demoPolicy: `0x${string}`;
  demoOwner: `0x${string}`;
  demoAgent: `0x${string}`;
  hcsTopic?: string;
  [k: string]: unknown;
};

/** deployments/<network>.json, written by the deploy scripts. */
export function loadDeployment(network: string): Deployment {
  return JSON.parse(fs.readFileSync(path.join(REPO_ROOT, "deployments", `${network}.json`), "utf8"));
}
