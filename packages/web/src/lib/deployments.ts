// Addresses come from deployments/<network>.json, written by the deploy scripts. Nothing is hard-coded in the UI.
import hedera from "../../../../deployments/hedera-testnet.json";
import tachi from "../../../../deployments/tachi-signet.json";
import { tachiSignet } from "@leash/shared";

export const DEPLOYED = {
  hedera: { chainId: 296, name: "Hedera testnet", vault: hedera.demoVault as `0x${string}`, policy: hedera.demoPolicy, factory: hedera.factory, adapter: hedera.miniAMMAdapter, hcsTopic: (hedera as { hcsTopic?: string }).hcsTopic },
  tachi: { chainId: tachiSignet.id, name: "Tachi Signet", vault: tachi.demoVault as `0x${string}`, policy: tachi.demoPolicy, factory: tachi.factory, adapter: tachi.miniAMMAdapter, fromBlock: (tachi as { fromBlock?: number }).fromBlock ?? 0 },
};

/** Direct (no-ENS) lookup link for the demo agent. */
export const demoHref = () => {
  const q = new URLSearchParams({ hedera: DEPLOYED.hedera.vault, tachi: DEPLOYED.tachi.vault, tachiFrom: String(DEPLOYED.tachi.fromBlock), label: "dca-agent" });
  if (DEPLOYED.hedera.hcsTopic) q.set("hcs", DEPLOYED.hedera.hcsTopic);
  return `/direct?${q}`;
};
