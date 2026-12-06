import fs from "node:fs";
import path from "node:path";

/** Loads KEY=VALUE lines from the repo's .env.local into process.env (no overwrite). */
export function loadEnv() {
  const p = path.resolve(import.meta.dirname, "../../../.env.local");
  if (!fs.existsSync(p)) return;
  for (const line of fs.readFileSync(p, "utf8").split("\n")) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^"(.*)"$/, "$1").replace(/\s+#.*$/, "").trim();
  }
}

export const TACHI_URL = "https://rpc-signet.tachibtc.com";
/** Mnemonic account index per role. Deployer = 0, agent = 1. */
export const ROLE_ACCOUNT = { deployer: 0, agent: 1 } as const;
export type Role = keyof typeof ROLE_ACCOUNT;
