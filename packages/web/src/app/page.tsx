import Link from "next/link";
import { Brand, Mark } from "@/components/Brand";
import { LiveStats } from "@/components/LiveStats";
import { SearchForm } from "@/components/SearchForm";
import { addrUrl } from "@/lib/chains";
import { DEPLOYED, demoHref } from "@/lib/deployments";

const REASONS = ["Paused", "AdapterNotAllowed", "TokenNotAllowed", "ZeroAmount", "OverMaxPerTx", "OverDailyCap", "Cooldown", "Slippage"];
const REPO = "https://github.com/ifeelsam/leash";

const STEPS = [
  ["01", "Owner sets the rules", "Per-trade and daily limits, an approval threshold, allowed tokens and exchanges, slippage, cooldown. Written into the vault's policy contract."],
  ["02", "Agent proposes, never holds", "The agent key can only call propose(). It reads live prices, computes signals in code, and asks a model for a structured decision."],
  ["03", "Reasoning is logged first", "The decision JSON is hashed and posted to a Hedera Consensus Service topic before any transaction is sent."],
  ["04", "The chain decides", "The vault executes, queues for the owner, or rejects with a reason. The decision hash is in the event, so anyone can check it."],
];

const OUTCOMES = [
  { name: "Executed", color: "#3ddc97", body: "Inside every limit. The swap runs immediately through an allow-listed exchange, with exact-amount approvals and a balance check." },
  { name: "Queued", color: "#ffb224", body: "Over the approval threshold. The amount is reserved against the daily cap and waits for the owner to approve or deny, with an expiry." },
  { name: "Rejected", color: "#ff5252", body: "Breaks a rule. No funds move. The transaction succeeds and emits ActionRejected with the reason, so every attempt stays visible onchain." },
];

const Section = ({ eyebrow, title, children }: { eyebrow: string; title: string; children: React.ReactNode }) => (
  <section className="mt-24">
    <div className="font-mono text-[12px] uppercase tracking-[0.2em] text-dim">{eyebrow}</div>
    <h2 className="mt-3 max-w-3xl font-serif text-4xl italic leading-tight tracking-tight sm:text-5xl">{title}</h2>
    <div className="mt-8">{children}</div>
  </section>
);

export default function Home() {
  const chains = [DEPLOYED.hedera, DEPLOYED.tachi];
  return (
    <main className="mx-auto max-w-5xl px-6 pb-16 pt-8">
      <header className="flex items-center justify-between">
        <Brand />
        <nav className="flex items-center gap-6 text-sm text-dim">
          <a href="#how" className="hover:text-bone">How it works</a>
          <a href="#live" className="hover:text-bone">Live demo</a>
          <a href="#contracts" className="hover:text-bone">Contracts</a>
          <a href={REPO} target="_blank" rel="noreferrer" className="hover:text-bone">GitHub</a>
        </nav>
      </header>

      <section className="flex flex-col items-center pb-8 pt-20 text-center">
        <div className="mb-8 opacity-90"><Mark size={84} /></div>
        <h1 className="font-serif text-6xl italic leading-[1.02] tracking-tight sm:text-7xl">The chain holds the leash.</h1>
        <p className="mt-5 max-w-2xl text-lg text-dim">AI agents can be tricked, hijacked or just wrong. Leash gives an agent a vault with onchain spending limits, so the contract, not the model, decides what actually moves.</p>
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <Link href={demoHref()} className="rounded-xl bg-bone px-6 py-4 font-semibold text-ink transition hover:bg-white">Open the live demo agent</Link>
          <a href="#how" className="rounded-xl border border-line2 px-6 py-4 font-semibold text-bone transition hover:border-bone/50">How it works</a>
        </div>
        <div className="mt-8 flex w-full justify-center"><SearchForm /></div>
        <p className="mt-3 text-xs text-dim2">Look up any agent by its ENS name. ENS agent names are not registered yet, so use the live demo agent above.</p>
      </section>

      <section id="live" className="mt-20 scroll-mt-8">
        <div className="mb-4 flex items-center justify-between"><div className="font-mono text-[12px] uppercase tracking-[0.2em] text-dim">Live from the chains</div><Link href={demoHref()} className="text-sm text-dim hover:text-bone">Open the full feed →</Link></div>
        <LiveStats />
        <p className="mt-3 text-sm text-dim2">Counted from vault events on Hedera testnet and Tachi Bitcoin Signet, refreshed every 30 seconds.</p>
      </section>

      <div id="how" className="scroll-mt-8" />
      <Section eyebrow="How it works" title="One vault per agent. Every limit enforced by the contract.">
        <div className="grid gap-4 sm:grid-cols-2">
          {STEPS.map(([n, t, b]) => (
            <div key={n} className="rounded-2xl border border-line2 bg-panel/70 p-6">
              <div className="font-mono text-sm text-dim2">{n}</div>
              <div className="mt-2 text-xl font-semibold tracking-tight">{t}</div>
              <p className="mt-2 text-[15px] leading-relaxed text-dim">{b}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section eyebrow="Every proposal ends one of three ways" title="Executed, queued for you, or rejected with the reason.">
        <div className="grid gap-4 md:grid-cols-3">
          {OUTCOMES.map((o) => (
            <div key={o.name} className="rounded-2xl border p-6" style={{ borderColor: `${o.color}55`, background: `linear-gradient(180deg, ${o.color}14, transparent 60%)` }}>
              <div className="text-3xl font-semibold tracking-tight" style={{ color: o.color }}>{o.name}</div>
              <p className="mt-3 text-[15px] leading-relaxed text-dim">{o.body}</p>
            </div>
          ))}
        </div>
        <div className="mt-6 flex flex-wrap gap-2">
          {REASONS.map((r) => (<span key={r} className="rounded-full border border-bad/40 bg-bad/10 px-3 py-1 font-mono text-[13px] text-bad">{r}</span>))}
        </div>
        <p className="mt-3 text-sm text-dim2">Eight rejection reasons, checked in this order. The first failure wins.</p>
      </Section>

      <Section eyebrow="Verifiable" title="Check any decision against what the vault recorded.">
        <div className="grid gap-4 md:grid-cols-[1.2fr_1fr]">
          <div className="rounded-2xl border border-line2 bg-panel/70 p-6 text-[15px] leading-relaxed text-dim">
            Before it acts, the agent canonicalises its decision (sorted keys, chain, vault, inputs, model output), hashes it with keccak256, and posts it to its Hedera Consensus Service topic. The hash travels in the <span className="font-mono text-bone">decisionHash</span> field of the vault&apos;s event. Open any action in the feed and the dashboard re-hashes the logged record and shows whether it matches. Messages posted to HCS cannot be edited or removed afterwards, and a forged or altered record would simply fail the hash check.
          </div>
          <pre className="overflow-auto rounded-2xl border border-line2 bg-ink/70 p-5 font-mono text-[12.5px] leading-relaxed text-dim">{`keccak256(canonical(record))
        ==
ActionRejected(decisionHash, reason)
ActionExecuted(decisionHash, …)
ActionQueued(decisionHash, id, …)`}</pre>
        </div>
      </Section>

      <Section eyebrow="Built on" title="Two chains, one set of contracts.">
        <div className="grid gap-4 md:grid-cols-3">
          {[
            ["Tachi Signet", "Bitcoin signet EVM. The vault and policy are split into two contracts of about 4 KB each to fit Tachi's per-transaction gas cap. Transactions are Schnorr-signed VTXO spends."],
            ["Hedera testnet", "Same contracts. Every agent decision and outcome is logged to a Hedera Consensus Service topic and read back from the mirror node."],
            ["ENS", "Agent identity, vault addresses and policy as ENS records on Sepolia, with the agent allowed to write only its own status. Library built and tested; registration is the next step."],
          ].map(([t, b]) => (
            <div key={t} className="rounded-2xl border border-line2 bg-panel/70 p-6"><div className="text-lg font-semibold tracking-tight">{t}</div><p className="mt-2 text-[15px] leading-relaxed text-dim">{b}</p></div>
          ))}
        </div>
      </Section>

      <Section eyebrow="Deployed" title="Everything is onchain and open source.">
        <div id="contracts" className="scroll-mt-8 overflow-hidden rounded-2xl border border-line2">
          {chains.map((c, i) => (
            <div key={c.name} className={`grid gap-3 bg-panel/70 p-6 md:grid-cols-[170px_1fr] ${i ? "border-t border-line2" : ""}`}>
              <div className="text-lg font-semibold tracking-tight">{c.name}</div>
              <dl className="space-y-1.5 font-mono text-[13px]">
                {([["demo vault", c.vault], ["policy", c.policy], ["factory", c.factory]] as const).map(([k, v]) => (
                  <div key={k} className="flex flex-wrap gap-x-4"><dt className="w-24 text-dim">{k}</dt><dd><a className="break-all text-bone underline decoration-dim2 underline-offset-4" href={addrUrl(c.chainId, v)} target="_blank" rel="noreferrer">{v}</a></dd></div>
                ))}
                {"hcsTopic" in c && c.hcsTopic && <div className="flex flex-wrap gap-x-4"><dt className="w-24 text-dim">HCS topic</dt><dd><a className="text-bone underline decoration-dim2 underline-offset-4" href={`https://hashscan.io/testnet/topic/${c.hcsTopic}`} target="_blank" rel="noreferrer">{c.hcsTopic}</a></dd></div>}
              </dl>
            </div>
          ))}
        </div>
      </Section>

      <footer className="mt-24 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-8 text-sm text-dim">
        <Brand />
        <div className="flex gap-6"><a href={REPO} target="_blank" rel="noreferrer" className="hover:text-bone">GitHub</a><Link href={demoHref()} className="hover:text-bone">Live demo</Link></div>
        <div className="w-full text-xs text-dim2">Testnet only. Built for ETHGlobal Agentic Markets.</div>
      </footer>
    </main>
  );
}
