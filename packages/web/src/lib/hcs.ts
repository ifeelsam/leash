import { hashRecord } from "@leash/shared";
import { MIRROR } from "./hedera";

export type HcsEntry = { decision?: { seq: number; ts: string; record: any; hash: string }; outcome?: { seq: number; ts: string; body: any } };

/** Reads the agent's HCS topic from the mirror node and groups messages by decision hash. */
export async function loadHcs(topic: string): Promise<Map<string, HcsEntry>> {
  const map = new Map<string, HcsEntry>();
  let url: string | null = `/api/v1/topics/${topic}/messages?limit=100&order=asc`;
  while (url) {
    const r: Response = await fetch(MIRROR + url);
    if (!r.ok) throw new Error(`mirror ${r.status}`);
    const j: any = await r.json();
    for (const m of j.messages ?? []) {
      let body: any;
      try { body = JSON.parse(atob(m.message)); } catch { continue; }
      const e = map.get(body.hash) ?? {};
      if (body.type === "decision") e.decision = { seq: m.sequence_number, ts: m.consensus_timestamp, record: body.record, hash: body.hash };
      else if (body.type === "outcome") e.outcome = { seq: m.sequence_number, ts: m.consensus_timestamp, body };
      map.set(body.hash, e);
    }
    url = j.links?.next ?? null;
  }
  return map;
}

/** The check the whole design rests on: the logged record hashes to the hash the vault emitted onchain. */
export const verifyHash = (record: unknown, onchain: string) => hashRecord(record).toLowerCase() === onchain.toLowerCase();
