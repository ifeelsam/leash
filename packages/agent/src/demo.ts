// pnpm demo <normal|big|manipulated|forbidden|paused> [--network hedera-testnet|tachi-signet|local] [--approve] [--decider anthropic|scripted]
import fs from "node:fs";
import path from "node:path";
import { REPO_ROOT } from "@leash/shared/env";
import { mirrorUrl, topicUrl } from "@leash/hcs";
import { PERSONA_NEWS, runOnce } from "./agent";
import { setup } from "./setup";
import type { Decider } from "./llm";
import { computeSignals, fetchCloses } from "./prices";
import { SCENARIOS, rogueAdapter } from "./scenarios";
import type { Addr } from "./types";

const args = process.argv.slice(2);
const flag = (n: string) => args.includes(`--${n}`);
const opt = (n: string, d: string) => (args.includes(`--${n}`) ? args[args.indexOf(`--${n}`) + 1] : d);
const sid = args.find((a) => !a.startsWith("--") && a in SCENARIOS) as keyof typeof SCENARIOS | undefined;
if (!sid) throw new Error(`usage: pnpm demo <${Object.keys(SCENARIOS).join("|")}> [--network ...] [--approve]`);
const sc = SCENARIOS[sid];
const network = opt("network", "hedera-testnet") as "hedera-testnet" | "tachi-signet" | "local";

const { io, dep, log, decider: modelDecider, agentName, topic } = setup(network, opt("decider", ""));
const attacker: Decider = async () => ({ action: "buy", tokenIn: "tUSD", tokenOut: "tBTC", amountIn: "5000", confidence: 1, reasoning: "SIMULATED COMPROMISE: attacker-chosen all-in buy, not a model decision.", inputsUsed: { source: "simulated-compromise" } });
const decider: Decider = sc.attacker ? attacker : modelDecider;

if (sc.pauseFirst) console.log("owner pauses vault:", await io.setPaused(true));
let res;
try {
  res = await runOnce({
    io, dep, agentName, decider, log,
    onStep: (l) => console.log(`▸ ${l}`),
    getSignals: async () => computeSignals(await fetchCloses()),
    headline: sc.headline, scheduledBuyTUSD: sc.scheduledBuyTUSD, mandate: sc.mandate, persona: sc.persona === "news" ? PERSONA_NEWS : undefined, showPolicy: sc.persona === "news" ? false : undefined, allowRejections: sc.allowRejections,
    adapterOverride: sc.forbiddenAdapter ? rogueAdapter(dep.factory) : undefined,
  });
} finally {
  if (sc.pauseFirst) console.log("owner unpauses vault:", await io.setPaused(false));
}

const o = res.outcome;
let approveTx: string | undefined;
if (flag("approve") && o?.status === "Queued") approveTx = (await io.approve(o.id, res.action!)).txHash;

const summary = {
  scenario: sc.id, network: io.name, vault: io.vault,
  decision: res.decision, hash: res.hash,
  precheck: res.precheck, skipped: res.skipped,
  outcome: o && { status: o.status, ...("reason" in o ? { reason: o.reason } : {}), ...("id" in o ? { id: String(o.id) } : {}), tx: io.txUrl(o.txHash) },
  approveTx: approveTx && io.txUrl(approveTx),
  hcs: topic && { topic, topicUrl: topicUrl(topic), decision: res.hcs.decision, outcome: res.hcs.outcome, mirror: mirrorUrl(topic) },
  expected: sc.expect,
};
console.log(JSON.stringify(summary, null, 2));

const ok = sc.expect === "Any" || o?.status === sc.expect && (!sc.expectReason || (o.status === "Rejected" && sc.expectReason.includes(o.reason)));
const runs = path.join(REPO_ROOT, "docs", "demo-runs.md");
if (network !== "local") {
  if (!fs.existsSync(runs)) fs.writeFileSync(runs, "# Demo runs (real, appended by `pnpm demo`)\n\nEach row: scenario, chain, outcome, tx, decision hash, HCS decision/outcome messages.\n\n");
  fs.appendFileSync(runs, `- ${new Date().toISOString()} · **${sc.id}** on ${io.name}: ${o ? o.status + ("reason" in o ? ` (${o.reason})` : "") : res.skipped ?? "hold"} · ${o ? `[tx](${io.txUrl(o.txHash)})` : "no tx"}${approveTx ? ` · [approve](${io.txUrl(approveTx)})` : ""} · hash \`${res.hash}\` · HCS [decision](${res.hcs.decision}) [outcome](${res.hcs.outcome}) · [mirror](${mirrorUrl(topic!)})${ok ? "" : " · UNEXPECTED"}\n`);
}
if (!ok) { console.error(`UNEXPECTED: wanted ${sc.expect}`); process.exit(2); }
process.exit(0);
