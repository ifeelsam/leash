import { AgentView } from "@/components/AgentView";

export default async function AgentPage({ params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  return <AgentView name={decodeURIComponent(name)} />;
}
