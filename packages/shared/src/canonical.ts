import { keccak256, toBytes } from "viem";

/** Canonical JSON: sorted keys at every depth, no whitespace, bigint → decimal string. Same input → same bytes. */
export function canonicalJson(v: unknown): string {
  const norm = (x: unknown): unknown =>
    typeof x === "bigint" ? x.toString()
    : Array.isArray(x) ? x.map(norm)
    : x && typeof x === "object" ? Object.fromEntries(Object.entries(x as object).filter(([, y]) => y !== undefined).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)).map(([k, y]) => [k, norm(y)]))
    : x;
  return JSON.stringify(norm(v));
}

/** keccak256 of the canonical JSON. The agent puts this in Action.decisionHash; the dashboard recomputes it from the HCS record. */
export const hashRecord = (record: unknown): `0x${string}` => keccak256(toBytes(canonicalJson(record)));

export const REASON_NAMES = ["Paused", "AdapterNotAllowed", "TokenNotAllowed", "ZeroAmount", "OverMaxPerTx", "OverDailyCap", "Cooldown", "Slippage"] as const;
