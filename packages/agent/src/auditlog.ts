import { createTopic, hederaClient, submit } from "@leash/hcs";
import type { AuditLog } from "./agent";
import { canonicalJson } from "./decision";

const MAX = 1024;

/** HCS-backed audit log. Decision message = {type, hash, record}; the hash is keccak256(canonical record). */
export function hcsAuditLog(topicId: string, client = hederaClient()): AuditLog {
  const send = async (m: object) => {
    let body = canonicalJson(m);
    if (Buffer.byteLength(body) > MAX) throw new Error(`audit message ${Buffer.byteLength(body)}B exceeds HCS ${MAX}B`);
    const s = await submit(client, topicId, body);
    return { ref: s.hashscan };
  };
  return {
    decision: (hash, record) => send({ type: "decision", hash, record }),
    outcome: (hash, o) => send({ type: "outcome", hash, ...o }),
  };
}

export { createTopic, hederaClient };

/** In-memory log for tests and dry runs. */
export function memoryAuditLog(): AuditLog & { messages: any[] } {
  const messages: any[] = [];
  return {
    messages,
    decision: async (hash, record) => (messages.push({ type: "decision", hash, record }), { ref: `mem:${messages.length}` }),
    outcome: async (hash, o) => (messages.push({ type: "outcome", hash, ...o }), { ref: `mem:${messages.length}` }),
  };
}
