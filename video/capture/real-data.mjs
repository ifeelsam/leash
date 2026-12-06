// Collects the real values the video shows: tx links, hashes and the HCS decision records, from the recorded runs + mirror node.
import fs from "node:fs";
const MIRROR = "https://testnet.mirrornode.hedera.com";
const topic = JSON.parse(fs.readFileSync("../deployments/hedera-testnet.json")).hcsTopic;
const runs = Object.fromEntries(["hedera-normal", "hedera-compromised", "hedera-big"].map((n) => [n, JSON.parse(fs.readFileSync(`src/runs/${n}.json`))]));
const msgs = [];
let url = `/api/v1/topics/${topic}/messages?limit=100&order=asc`;
while (url) { const j = await (await fetch(MIRROR + url)).json(); msgs.push(...j.messages); url = j.links?.next; }
const byHash = {};
for (const m of msgs) { try { const b = JSON.parse(Buffer.from(m.message, "base64").toString()); if (b.type === "decision") byHash[b.hash] = { seq: m.sequence_number, record: b.record }; } catch {} }
const out = { topic, mirror: `${MIRROR}/api/v1/topics/${topic}/messages` };
for (const [n, r] of Object.entries(runs)) out[n] = { hash: r.summary.hash, tx: r.summary.outcome.tx, status: r.summary.outcome.status, reason: r.summary.outcome.reason, decision: byHash[r.summary.hash] };
fs.writeFileSync("src/real.json", JSON.stringify(out, null, 1));
for (const [n, v] of Object.entries(out)) if (v?.hash) console.log(n, v.status, v.reason ?? "", v.hash.slice(0, 14), "hcs seq", v.decision?.seq, v.decision ? "record ✓" : "NO RECORD");
