// Long-running agent: pnpm --filter @leash/agent agent [--network hedera-testnet|tachi-signet|local] [--interval 300] [--once]
// Env: DCA_BASE_TUSD (default 100), AGENT_INTERVAL_SEC, AGENT_MAX_FAILURES, AGENT_COOLDOWN_SEC. Never logs keys.
import { runOnce } from "./agent";
import { Breaker } from "./breaker";
import { computeSignals, fetchCloses } from "./prices";
import { setup, type Network } from "./setup";

const args = process.argv.slice(2);
const opt = (n: string, d: string) => (args.includes(`--${n}`) ? args[args.indexOf(`--${n}`) + 1] : d);
const network = opt("network", "hedera-testnet") as Network;
const intervalSec = Number(opt("interval", process.env.AGENT_INTERVAL_SEC ?? "300"));
const base = Number(process.env.DCA_BASE_TUSD ?? "100");
const breaker = new Breaker(Number(process.env.AGENT_MAX_FAILURES ?? "3"), Number(process.env.AGENT_COOLDOWN_SEC ?? "600") * 1000);
const { io, dep, log, decider, agentName } = setup(network);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const ts = () => new Date().toISOString();

console.log(`${ts()} leash agent · ${agentName} · ${io.name} · vault ${io.vault} · every ${intervalSec}s · base ${base} tUSD`);
for (;;) {
  if (breaker.open) { console.log(`${ts()} circuit open, resuming in ${Math.ceil(breaker.waitMs / 1000)}s`); await sleep(Math.min(breaker.waitMs, 30_000) + 100); continue; }
  try {
    const r = await runOnce({ io, dep, agentName, decider, log, getSignals: async () => computeSignals(await fetchCloses()), scheduledBuyTUSD: base, onStep: (l) => console.log(`${ts()} ▸ ${l}`) });
    breaker.success();
    console.log(`${ts()} cycle done: ${r.outcome?.status ?? r.skipped ?? "hold"}${r.outcome && "txHash" in r.outcome ? ` ${io.txUrl(r.outcome.txHash)}` : ""}`);
  } catch (e) {
    breaker.failure();
    console.error(`${ts()} cycle failed: ${(e as Error).message.split("\n")[0]}`);
  }
  if (args.includes("--once")) process.exit(breaker.open ? 1 : 0);
  await sleep(intervalSec * 1000);
}
