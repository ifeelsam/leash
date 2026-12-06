// Shared wiring for the demo runner and the long-running agent: chain IO, deployment, audit log, decider.
import { loadDeployment, loadEnv, type Deployment } from "@leash/shared/env";
import { hcsAuditLog, memoryAuditLog } from "./auditlog";
import { evmTransport } from "./chains/evm";
import { tachiTransport } from "./chains/tachi";
import { VaultIO } from "./chains/vaultio";
import { anthropicDecider, claudeCliDecider, type Decider } from "./llm";
import type { AuditLog } from "./agent";

export type Network = "hedera-testnet" | "tachi-signet" | "local";

const ANVIL = { owner: "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80", agent: "0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d" } as const;

export function setup(network: Network, deciderName?: string): { io: VaultIO; dep: Deployment; log: AuditLog; decider: Decider; agentName: string; topic?: string } {
  loadEnv();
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
  // The audit log is always the agent's HCS topic on Hedera (even for Tachi actions); local runs use memory.
  const topic = network === "local" ? undefined : loadDeployment("hedera-testnet").hcsTopic;
  if (network !== "local" && !topic) throw new Error("no hcsTopic in deployments/hedera-testnet.json; run `pnpm --filter @leash/agent setup:hcs`");
  const log = topic ? hcsAuditLog(topic) : memoryAuditLog();
  const which = deciderName ?? (process.env.ANTHROPIC_API_KEY ? "anthropic" : "claude-cli");
  const decider = which === "claude-cli" ? claudeCliDecider() : anthropicDecider();
  const agentName = process.env.AGENT_ENS_NAME ?? `agent:${(dep.demoAgent as string).slice(0, 8)}`;
  return { io, dep, log, decider, agentName, topic };
}
