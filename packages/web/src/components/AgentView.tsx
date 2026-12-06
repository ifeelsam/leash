"use client";
import { useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { Fragment, useState } from "react";
import { Brand } from "./Brand";
import { Reasoning } from "./Reasoning";
import { COLORS, Card, Pill, Spinner, ago, short } from "./ui";
import { addrUrl, chainName, fmt, loadActivity, loadPolicy, txUrl, type Activity, type ChainCfg, type PolicyView } from "@/lib/chains";
import { resolveAgent, type AgentProfile } from "@/lib/ens";
import { loadHcs, verifyHash } from "@/lib/hcs";
import { approveAction, connectOwner, denyAction, setPaused } from "@/lib/owner";
import { hederaTestnet } from "@leash/shared";

const REFRESH = 15_000;

export function AgentView({ name, direct }: { name: string; direct?: AgentProfile }) {
  const qc = useQueryClient();
  const profile = useQuery({ queryKey: ["agent", name], queryFn: () => (direct ? Promise.resolve(direct) : resolveAgent(name)), retry: 0 });
  const chains = profile.data?.chains ?? [];
  const policies = useQueries({ queries: chains.map((c) => ({ queryKey: ["policy", c.chainId, c.vault], queryFn: () => loadPolicy(c), refetchInterval: REFRESH })) });
  const acts = useQueries({ queries: chains.map((c) => ({ queryKey: ["activity", c.chainId, c.vault], queryFn: () => loadActivity(c), refetchInterval: REFRESH })) });
  const hcs = useQuery({ queryKey: ["hcs", profile.data?.hcsTopic], queryFn: () => loadHcs(profile.data!.hcsTopic!), enabled: !!profile.data?.hcsTopic, refetchInterval: REFRESH });
  const [account, setAccount] = useState<`0x${string}` | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const all: Activity[] = acts.flatMap((a) => a.data ?? []);
  const resolved = new Set(all.filter((a) => a.kind === "Approved" || a.kind === "Denied").map((a) => `${a.chainId}:${a.id}`));
  const feed = all.filter((a) => a.kind !== "Approved" && a.kind !== "Denied").sort((x, y) => y.time - x.time);
  const hedera = chains.find((c) => c.chainId === hederaTestnet.id);
  const hederaPolicy = policies[chains.findIndex((c) => c.chainId === hederaTestnet.id)]?.data;
  const isOwner = !!account && !!hederaPolicy && account.toLowerCase() === hederaPolicy.owner.toLowerCase();

  const run = async (key: string, f: () => Promise<unknown>) => {
    setBusy(key); setErr(null);
    try { await f(); await new Promise((r) => setTimeout(r, 5000)); await qc.invalidateQueries(); } catch (e: any) { setErr(e.shortMessage ?? e.message); } finally { setBusy(null); }
  };

  if (profile.isLoading) return <Shell><div className="flex items-center gap-3 text-dim"><Spinner /> Resolving <span className="font-mono text-bone">{name}</span> on Sepolia…</div></Shell>;
  if (profile.error) return <Shell><Card title="Could not resolve"><p className="font-mono text-bad">{(profile.error as Error).message}</p><Link href="/" className="mt-4 inline-block text-sm text-dim underline">Try another name</Link></Card></Shell>;
  const p = profile.data!;

  return (
    <Shell>
      <div className="rise flex flex-wrap items-center gap-3">
        <h1 className="font-mono text-3xl tracking-tight sm:text-4xl">{p.name}</h1>
        <Pill color={direct ? "#8c919b" : "#3ddc97"}>{direct ? "direct vault lookup · no ENS" : "✓ resolves on Sepolia"}</Pill>
        <div className="flex-1" />
        {account ? <Pill color={isOwner ? "#3ddc97" : "#8c919b"}>{isOwner ? "owner" : "connected"} {short(account)}</Pill>
          : <button onClick={() => connectOwner().then(setAccount).catch((e) => setErr(e.message))} className="rounded-xl border border-line2 px-4 py-2 text-sm text-dim transition hover:border-bone/50 hover:text-bone">Connect owner wallet</button>}
      </div>
      {err && <p className="rounded-lg border border-bad/40 bg-bad/10 px-4 py-2 font-mono text-sm text-bad">{err}</p>}

      <div className="grid gap-5 lg:grid-cols-[380px_1fr]">
        <div className="space-y-5">
          <Card title="Identity">
            {p.description && <p className="mb-4 text-[15px] leading-relaxed text-bone/90">{p.description}</p>}
            <dl className="space-y-2.5 text-sm">
              {p.addresses.map((a) => (<div key={a.coinType} className="flex justify-between gap-3"><dt className="text-dim">{a.label}</dt><dd className="font-mono text-bone">{a.address ? short(a.address) : <span className="text-dim2">not set</span>}</dd></div>))}
              {p.hcsTopic && <div className="flex justify-between gap-3"><dt className="text-dim">HCS topic</dt><dd><a className="font-mono text-bone underline decoration-dim2 underline-offset-4" href={`https://hashscan.io/testnet/topic/${p.hcsTopic}`} target="_blank" rel="noreferrer">{p.hcsTopic}</a></dd></div>}
              {chains.map((c) => (<div key={c.chainId} className="flex justify-between gap-3"><dt className="text-dim">{chainName(c.chainId)} vault</dt><dd><a className="font-mono text-bone underline decoration-dim2 underline-offset-4" href={addrUrl(c.chainId, c.vault)} target="_blank" rel="noreferrer">{short(c.vault)}</a></dd></div>))}
            </dl>
            {p.status && <div className="mt-5 rounded-xl border border-line bg-ink/60 p-4"><div className="mb-1 font-mono text-[11px] uppercase tracking-[0.18em] text-dim">leash.status · written by the agent</div><div className="font-mono text-sm">{p.status}</div></div>}
          </Card>
          {chains.map((c, i) => <PolicyCard key={c.chainId} c={c} q={policies[i]} published={p.policy} owner={isOwner && c.chainId === hederaTestnet.id} account={account} busy={busy} run={run} />)}
        </div>

        <Card title="Activity · both chains" right={acts.some((a) => a.isFetching) ? <Spinner /> : <span className="font-mono text-xs text-dim2">live · refreshes every {REFRESH / 1000}s</span>}>
          {acts.some((a) => a.error) && <p className="mb-3 font-mono text-sm text-bad">{String((acts.find((a) => a.error)?.error as Error).message)}</p>}
          {feed.length === 0 && !acts.some((a) => a.isLoading) && <p className="text-dim">No actions yet.</p>}
          <ul className="space-y-3">
            {feed.map((a) => {
              const key = `${a.chainId}:${a.tx}:${a.decisionHash}`;
              const pending = a.kind === "Queued" && !resolved.has(`${a.chainId}:${a.id}`);
              const color = COLORS[a.kind];
              const tok = policies.flatMap((q) => q.data?.tokens ?? []);
              const dec = (addr?: string) => tok.find((t) => t.address.toLowerCase() === addr?.toLowerCase());
              const tin = dec(a.action?.tokenIn) ?? tok.find((t) => t.symbol === "tUSD");
              return (
                <li key={key} className="rise rounded-xl border bg-panel2/60 transition" style={{ borderColor: `${color}${open === key ? "99" : "44"}` }}>
                  <button onClick={() => setOpen(open === key ? null : key)} className="flex w-full flex-wrap items-center gap-4 p-4 text-left">
                    <Glyph kind={a.kind} />
                    <div className="min-w-0 flex-1">
                      <div className="text-[17px] font-medium tracking-tight">{headline(a, tin?.decimals ?? 6, tin?.symbol ?? "tUSD")}</div>
                      <div className="mt-1 font-mono text-[13px]" style={{ color: a.kind === "Rejected" ? "#ff9b9b" : "#8c919b" }}>{detail(a)}</div>
                    </div>
                    <div className="text-right">
                      <Pill color={color}>{pending ? "Queued · awaiting owner" : resolvedLabel(a, resolved)}</Pill>
                      <div className="mt-1.5 font-mono text-xs text-dim2">{a.chainName} · {ago(a.time)}</div>
                    </div>
                  </button>
                  {open === key && (
                    <div className="space-y-4 border-t border-line p-4">
                      <Reasoning hash={a.decisionHash} entry={hcs.data?.get(a.decisionHash)} topic={p.hcsTopic} />
                      <div className="flex flex-wrap items-center gap-3 font-mono text-[13px]">
                        <a className="text-dim underline underline-offset-4 hover:text-bone" href={txUrl(a.chainId, a.tx)} target="_blank" rel="noreferrer">View transaction ↗</a>
                        {a.kind === "Rejected" && <span className="text-dim2">A rejection is a successful transaction that moved no funds.</span>}
                      </div>
                    </div>
                  )}
                  {pending && a.chainId === hederaTestnet.id && hedera && (
                    <div className="flex items-center gap-3 border-t border-line px-4 py-3">
                      {isOwner ? (
                        <>
                          <button disabled={!!busy} onClick={() => run(`ap${a.id}`, () => approveAction(account!, hedera.vault, a))} className="rounded-lg bg-ok px-4 py-2 text-sm font-semibold text-ink disabled:opacity-50">{busy === `ap${a.id}` ? "Approving…" : "Approve"}</button>
                          <button disabled={!!busy} onClick={() => run(`dn${a.id}`, () => denyAction(account!, hedera.vault, a))} className="rounded-lg border border-line2 px-4 py-2 text-sm text-dim disabled:opacity-50">{busy === `dn${a.id}` ? "Denying…" : "Deny"}</button>
                        </>
                      ) : <span className="text-sm text-dim">Only the vault owner can approve or deny. Connect the owner wallet.</span>}
                    </div>
                  )}
                  {pending && a.chainId !== hederaTestnet.id && <div className="border-t border-line px-4 py-3 text-sm text-dim">Tachi transactions spend VTXOs and use Schnorr signatures, so the owner approves from the CLI: pnpm --filter @leash/agent owner approve --network tachi-signet --id {String(a.id)}</div>}
                </li>
              );
            })}
          </ul>
        </Card>
      </div>
      {p.hcsTopic && (
        <Card title="Decision log · Hedera Consensus Service" right={<a className="font-mono text-xs text-dim underline underline-offset-4 hover:text-bone" href={`https://hashscan.io/testnet/topic/${p.hcsTopic}`} target="_blank" rel="noreferrer">topic {p.hcsTopic} ↗</a>}>
          <p className="mb-4 text-sm text-dim">Every decision the agent made, including the ones where it held or skipped and no transaction was sent. Each record is hashed and checked against its own logged hash.</p>
          {hcs.isLoading && <Spinner />}
          <ul className="divide-y divide-line">
            {[...(hcs.data?.values() ?? [])].filter((e) => e.decision).sort((a, b) => b.decision!.seq - a.decision!.seq).slice(0, 12).map((e) => {
              const d = e.decision!.record.decision;
              const ok = verifyHash(e.decision!.record, e.decision!.hash);
              const status = e.outcome?.body.status ?? "pending";
              return (
                <li key={e.decision!.hash} className="flex flex-wrap items-start gap-x-6 gap-y-1 py-3">
                  <div className="w-24 shrink-0 font-mono text-xs text-dim2">#{e.decision!.seq} · {chainName(e.decision!.record.chainId)}</div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[15px]"><span className="font-medium">{d.action === "buy" ? `Buy ${d.amountIn} ${d.tokenIn}` : "Hold"}</span> <span className="text-dim">· confidence {d.confidence}</span></div>
                    <div className="mt-0.5 text-sm text-dim">{d.reasoning}</div>
                  </div>
                  <div className="flex items-center gap-2"><Pill color={ok ? "#3ddc97" : "#ff5252"}>{ok ? "✓ hash" : "✕ hash"}</Pill><Pill>{status}{e.outcome?.body.reason ? ` · ${e.outcome.body.reason}` : ""}</Pill></div>
                </li>
              );
            })}
          </ul>
        </Card>
      )}
    </Shell>
  );
}

const Shell = ({ children }: { children: React.ReactNode }) => (
  <main className="mx-auto max-w-[1280px] space-y-5 px-5 py-6 sm:px-8"><header className="flex items-center justify-between pb-2"><Brand /><Link href="/" className="text-sm text-dim hover:text-bone">New lookup</Link></header>{children}<footer className="pb-8 pt-6 text-center font-mono text-xs text-dim2">Everything on this page is read live from the vault contracts, the agent&apos;s HCS topic, and its ENS records when present.</footer></main>
);

const Glyph = ({ kind }: { kind: Activity["kind"] }) => {
  const c = COLORS[kind];
  return (
    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border" style={{ borderColor: `${c}55`, background: `${c}18` }}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
        {kind === "Executed" && <path d="M5 12.5 L10 17.5 L19 7" />}
        {kind === "Queued" && <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5 V12 L15 14" /></>}
        {kind === "Rejected" && <path d="M6 6 L18 18 M18 6 L6 18" />}
      </svg>
    </span>
  );
};

const headline = (a: Activity, dec: number, sym: string) =>
  a.kind === "Rejected" ? "Proposal rejected" : a.kind === "Queued" ? `Large buy · ${a.amountIn !== undefined ? fmt(a.amountIn, dec) : ""} ${sym}` : `Buy · ${a.amountIn !== undefined ? fmt(a.amountIn, dec) : ""} ${sym}`;

const REASON_TEXT: Record<string, string> = {
  Paused: "the vault is paused", AdapterNotAllowed: "the exchange is not on the allow-list", TokenNotAllowed: "token not allowed", ZeroAmount: "amount was zero",
  OverMaxPerTx: "over the per-trade limit", OverDailyCap: "would exceed the daily cap", Cooldown: "still in cooldown", Slippage: "minOut worse than the allowed slippage",
};
const detail = (a: Activity) =>
  a.kind === "Rejected" ? `${a.reason} — ${REASON_TEXT[a.reason ?? ""] ?? ""} · no funds moved`
  : a.kind === "Executed" ? `received ${a.amountOut !== undefined ? fmt(a.amountOut, 8) : ""} tBTC · ${short(a.decisionHash, 8, 4)}`
  : `needs owner approval · id ${a.id} · ${short(a.decisionHash, 8, 4)}`;
const resolvedLabel = (a: Activity, resolved: Set<string>) => (a.kind === "Queued" && resolved.has(`${a.chainId}:${a.id}`) ? "Queued · resolved" : a.kind);

function PolicyCard({ c, q, published, owner, account, busy, run }: { c: ChainCfg; q: { data?: PolicyView; isLoading: boolean; error: unknown }; published?: Record<string, string | number>; owner: boolean; account: `0x${string}` | null; busy: string | null; run: (k: string, f: () => Promise<unknown>) => Promise<void> }) {
  const d = q.data;
  const usd = d?.tokens.find((t) => t.symbol === "tUSD") ?? d?.tokens[0];
  const pct = usd && usd.dailyCap > 0n ? Math.min(100, Number((usd.spentToday * 10000n) / usd.dailyCap) / 100) : 0;
  const mismatch = usd && published && Object.entries(published).some(([k, v]) => ({ maxPerTx: fmt(usd.maxPerTx, usd.decimals), dailyCap: fmt(usd.dailyCap, usd.decimals) } as Record<string, string>)[k] !== undefined && String(v).replace(/,/g, "") !== (k === "maxPerTx" ? fmt(usd.maxPerTx, usd.decimals) : fmt(usd.dailyCap, usd.decimals)).replace(/,/g, ""));
  return (
    <Card title={`Policy · ${chainName(c.chainId)}`} right={d && <Pill color={d.paused ? "#ff5252" : "#3ddc97"}>{d.paused ? "paused" : "active"}</Pill>}>
      {q.isLoading && <Spinner />}
      {!!q.error && <p className="font-mono text-sm text-bad">{String((q.error as Error).message)}</p>}
      {d && usd && (
        <>
          <div className="font-mono text-[11px] uppercase tracking-[0.18em] text-dim">Spent today · {usd.symbol}</div>
          <div className="mt-1 flex items-baseline gap-2"><span className="text-4xl font-semibold tracking-tight tabular-nums">{fmt(usd.spentToday, usd.decimals)}</span><span className="text-dim">/ {fmt(usd.dailyCap, usd.decimals)}</span></div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-ok shadow-[0_0_14px_#3ddc9788] transition-all duration-700" style={{ width: `${pct}%` }} /></div>
          <dl className="mt-5 space-y-2 text-sm">
            {[["max per trade", `${fmt(usd.maxPerTx, usd.decimals)} ${usd.symbol}`], ["daily cap", `${fmt(usd.dailyCap, usd.decimals)} ${usd.symbol}`], ["approval above", `${fmt(usd.approvalThreshold, usd.decimals)} ${usd.symbol}`], ["max slippage", `${(d.maxSlippageBps / 100).toFixed(2)}%`], ["cooldown", `${d.cooldownSec}s`], ["vault holds", d.tokens.map((t) => `${fmt(t.balance, t.decimals)} ${t.symbol}`).join(" · ")]].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-3"><dt className="text-dim">{k}</dt><dd className="text-right font-mono">{v}</dd></div>
            ))}
          </dl>
          {published && <div className="mt-4 flex items-center gap-2 text-xs text-dim">leash.policy on ENS: <Pill color={mismatch ? "#ffb224" : "#3ddc97"}>{mismatch ? "differs from the vault" : "matches the vault"}</Pill></div>}
          {owner && account && <button disabled={!!busy} onClick={() => run("pause", () => setPaused(account, d.policy, !d.paused))} className="mt-5 w-full rounded-lg border border-line2 px-4 py-2.5 text-sm text-bone transition hover:border-bone/50 disabled:opacity-50">{busy === "pause" ? "Sending…" : d.paused ? "Unpause vault" : "Pause vault"}</button>}
        </>
      )}
    </Card>
  );
}
