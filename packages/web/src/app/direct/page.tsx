"use client";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { AgentView } from "@/components/AgentView";
import type { AgentProfile } from "@/lib/ens";

/** Look an agent up by its vault addresses (no ENS): /direct?hedera=0x..&tachi=0x..&tachiFrom=N&hcs=0.0.x&label=name */
function Direct() {
  const q = useSearchParams();
  const chains: AgentProfile["chains"] = [];
  if (q.get("hedera")) chains.push({ chainId: 296, vault: q.get("hedera") as `0x${string}` });
  if (q.get("tachi")) chains.push({ chainId: 1413695561, vault: q.get("tachi") as `0x${string}`, fromBlock: Number(q.get("tachiFrom") ?? 0) });
  const label = q.get("label") ?? "agent";
  const profile: AgentProfile = { name: label, description: q.get("about") ?? undefined, addresses: [], chains, hcsTopic: q.get("hcs") ?? undefined };
  return <AgentView name={label} direct={profile} />;
}

export default function Page() {
  return (<Suspense fallback={null}><Direct /></Suspense>);
}
