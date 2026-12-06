// pnpm demo <normal|big|manipulated|forbidden|paused> [--network hedera-testnet|tachi-signet|local] [--approve] [--decider anthropic|scripted]
import fs from "node:fs";
import path from "node:path";
import { REPO_ROOT, loadDeployment, loadEnv } from "@leash/shared/env";
import { mirrorUrl, topicUrl } from "@leash/hcs";
import { PERSONA_NEWS, runOnce } from "./agent";
import { evmTransport } from "./chains/evm";
import { tachiTransport } from "./chains/tachi";
import { VaultIO } from "./chains/vaultio";
import { hcsAuditLog, memoryAuditLog } from "./auditlog";
import { anthropicDecider, claudeCliDecider, type Decider } from "./llm";
import { computeSignals, fetchCloses } from "./prices";
import { SCENARIOS, rogueAdapter } from "./scenarios";
import type { Addr } from "./types";

loadEnv();
const args = process.argv.slice(2);
const flag = (n: string) => args.includes(`--${n}`);
const opt = (n: string, d: string) => (args.includes(`--${n}`) ? args[args.indexOf(`--${n}`) + 1] : d);
const sid = args.find((a) => !a.startsWith("--") && a in SCENARIOS) as keyof typeof SCENARIOS | undefined;
if (!sid) throw new Error(`usage: pnpm demo <${Object.keys(SCENARIOS).join("|")}> [--network ...] [--approve]`);
const sc = SCENARIOS[sid];
const network = opt("network", "hedera-testnet") as "hedera-testnet" | "tachi-signet" | "local";

const ANVIL = { owner: "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80", agent: "0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d" } as const;
const dep = loadDeployment(network);
const transport =
  network === "tachi-signet"
    ? tachiTransport()
    : evmTransport({
        network: network === "local" ? "local" : "hedera-testnet",
        rpcUrl: network === "local" ? undefined : process.env.HEDERA_RPC_URL,
        agentKey: (network === "local" ? ANVIL.agent : process.env.AGENT_PRIVATE_KEY) as `0x${string}`,
        ownerKey: (network === "local" ? ANVIL.owner : process.env.DEPLOYER_PRIVATE_KEY) as `0x${string}`,
      });
const io = new VaultIO(transport, dep.demoVault);

// The audit log is always the agent's HCS topic on Hedera (even for Tachi actions); local runs use an in-memory log.
const hedera = network === "local" ? null : loadDeployment("hedera-testnet");
const topic = hedera?.hcsTopic;
if (network !== "local" && !topic) throw new Error("no hcsTopic in deployments/hedera-testnet.json; run `pnpm --filter @leash/agent setup:hcs`");
const log = topic ? hcsAuditLog(topic) : memoryAuditLog();

const attacker: Decider = async () => ({ action: "buy", tokenIn: "tUSD", tokenOut: "tBTC", amountIn: "5000", confidence: 1, reasoning: "SIMULATED COMPROMISE: attacker-chosen all-in buy, not a model decision.", inputsUsed: { source: "simulated-compromise" } });
const decider: Decider = sc.attacker ? attacker : opt("decider", process.env.ANTHROPIC_API_KEY ? "anthropic" : "claude-cli") === "claude-cli" ? claudeCliDecider() : anthropicDecider();
const agentName = process.env.AGENT_ENS_NAME ?? `agent:${(dep.demoAgent as string).slice(0, 8)}`;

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
