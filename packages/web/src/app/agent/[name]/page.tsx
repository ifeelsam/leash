import { Suspense } from "react";
import { AgentView } from "@/components/AgentView";

async function Resolved({ params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  return <AgentView name={decodeURIComponent(name)} />;
}

export default function AgentPage({ params }: { params: Promise<{ name: string }> }) {
  return (<Suspense fallback={null}><Resolved params={params} /></Suspense>);
}
