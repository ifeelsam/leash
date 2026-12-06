"use client";
import { useQueries } from "@tanstack/react-query";
import { loadActivity } from "@/lib/chains";
import { DEPLOYED } from "@/lib/deployments";
import { Spinner } from "./ui";

const cfgs = [
  { chainId: DEPLOYED.hedera.chainId, vault: DEPLOYED.hedera.vault },
  { chainId: DEPLOYED.tachi.chainId, vault: DEPLOYED.tachi.vault, fromBlock: DEPLOYED.tachi.fromBlock },
];

/** Live counts from the vault events of the demo agent on both chains. */
export function LiveStats() {
  const qs = useQueries({ queries: cfgs.map((c) => ({ queryKey: ["home-activity", c.chainId, c.vault], queryFn: () => loadActivity(c), refetchInterval: 30_000 })) });
  const all = qs.flatMap((q) => q.data ?? []);
  const loading = qs.some((q) => q.isLoading);
  const n = (k: string) => all.filter((a) => a.kind === k).length;
  const tiles = [
    { label: "Executed", value: n("Executed"), color: "#3ddc97", sub: "inside every limit" },
    { label: "Queued", value: n("Queued"), color: "#ffb224", sub: "waited for the owner" },
    { label: "Rejected", value: n("Rejected"), color: "#ff5252", sub: "no funds moved" },
  ];
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {tiles.map((t) => (
        <div key={t.label} className="rounded-2xl border bg-panel/70 p-6" style={{ borderColor: `${t.color}44` }}>
          <div className="font-mono text-[12px] uppercase tracking-[0.18em]" style={{ color: t.color }}>{t.label}</div>
          <div className="mt-3 flex items-baseline gap-3 text-6xl font-semibold tabular-nums tracking-tight">{loading ? <Spinner /> : t.value}</div>
          <div className="mt-2 text-sm text-dim">{t.sub} · Hedera + Tachi</div>
        </div>
      ))}
    </div>
  );
}
