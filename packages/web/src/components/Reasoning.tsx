"use client";
import { canonicalJson } from "@leash/shared";
import { verifyHash, type HcsEntry } from "@/lib/hcs";
import { Pill } from "./ui";

/** The reasoning view: the decision the agent logged to HCS before acting, and whether it hashes to what the vault emitted. */
export function Reasoning({ hash, entry, topic }: { hash: string; entry?: HcsEntry; topic?: string }) {
  if (!entry?.decision) {
    return <p className="text-sm text-dim">No HCS decision found for this hash{topic ? <> on topic <span className="font-mono">{topic}</span></> : ""}. {topic ? "" : "The agent's ENS name has no leash.hcs record."}</p>;
  }
  const ok = verifyHash(entry.decision.record, hash);
  const d = entry.decision.record.decision;
  return (
    <div className="grid gap-4 md:grid-cols-[1fr_1fr]">
      <div>
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <Pill color={ok ? "#3ddc97" : "#ff5252"}>{ok ? "✓ hash matches the onchain decisionHash" : "✕ hash does NOT match"}</Pill>
          <Pill>HCS #{entry.decision.seq}</Pill>
        </div>
        <p className="text-[15px] leading-relaxed text-bone/90">&ldquo;{d.reasoning}&rdquo;</p>
        <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2 font-mono text-[13px] text-dim">
          <dt>action</dt><dd className="text-bone">{d.action} {d.amountIn} {d.tokenIn} → {d.tokenOut}</dd>
          <dt>confidence</dt><dd className="text-bone">{d.confidence}</dd>
          {Object.entries(entry.decision.record.inputs ?? {}).map(([k, v]) => (<><dt key={`k${k}`}>{k}</dt><dd key={`v${k}`} className="break-words text-bone">{String(v)}</dd></>))}
        </dl>
        <p className="mt-4 break-all font-mono text-[12px] text-dim2">keccak256(record) = {hash}</p>
        {entry.outcome && <p className="mt-2 font-mono text-[12px] text-dim">outcome logged: {entry.outcome.body.status}{entry.outcome.body.reason ? ` (${entry.outcome.body.reason})` : ""}</p>}
      </div>
      <pre className="max-h-72 overflow-auto rounded-xl border border-line bg-ink/70 p-4 font-mono text-[12px] leading-relaxed text-dim">{JSON.stringify(JSON.parse(canonicalJson(entry.decision.record)), null, 2)}</pre>
    </div>
  );
}
