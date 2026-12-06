// Creates the agent's HCS topic once and records it in deployments/<network>.json as `hcsTopic`.
//   pnpm --filter @leash/agent setup:hcs [network=hedera-testnet]
import fs from "node:fs";
import path from "node:path";
import { REPO_ROOT, loadEnv } from "@leash/shared/env";
import { createTopic, hederaClient, topicUrl } from "@leash/hcs";

loadEnv();
const network = process.argv[2] ?? "hedera-testnet";
const file = path.join(REPO_ROOT, "deployments", `${network}.json`);
const dep = JSON.parse(fs.readFileSync(file, "utf8"));
if (dep.hcsTopic) {
  console.log(`topic already set: ${dep.hcsTopic} ${topicUrl(dep.hcsTopic)}`);
  process.exit(0);
}
const topic = await createTopic(hederaClient(), `leash audit log · vault ${dep.demoVault}`);
dep.hcsTopic = topic;
fs.writeFileSync(file, JSON.stringify(dep, null, 2) + "\n");
console.log(`created ${topic} ${topicUrl(topic)}`);
process.exit(0);
