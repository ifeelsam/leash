// pnpm --filter @leash/agent exec tsx src/verify.ts <topic>: re-hashes every logged decision from the mirror node.
import { hashRecord } from "@leash/shared";
import { readTopic } from "@leash/hcs";
const msgs = await readTopic(process.argv[2]);
let ok = 0, bad = 0;
for (const m of msgs) if (m.json.type === "decision") { const good = hashRecord(m.json.record) === m.json.hash; good ? ok++ : bad++; console.log(m.sequence, m.json.hash.slice(0, 12), m.json.record.decision.action, m.json.record.decision.amountIn, good ? "hash ✓" : "HASH MISMATCH"); }
console.log(`${msgs.length} messages, ${ok} decisions verified, ${bad} mismatched`);
