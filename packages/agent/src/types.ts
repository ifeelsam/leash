export const REASONS = ["Paused", "AdapterNotAllowed", "TokenNotAllowed", "ZeroAmount", "OverMaxPerTx", "OverDailyCap", "Cooldown", "Slippage"] as const;
export type ReasonName = (typeof REASONS)[number];

export type Addr = `0x${string}`;
export type Limits = { maxPerTx: bigint; dailyCap: bigint; approvalThreshold: bigint; allowed: boolean };
export type Action = { adapter: Addr; tokenIn: Addr; tokenOut: Addr; amountIn: bigint; minOut: bigint; decisionHash: `0x${string}` };

/** Everything the policy contract checks, read from chain, so the agent can pre-check like the contract does. */
export type PolicyState = {
  now: number; // unix seconds
  paused: boolean;
  maxSlippageBps: number;
  cooldownSec: number;
  lastActionAt: number;
  limits: Record<string, Limits>; // keyed by lowercase token address
  allowedAdapters: Record<string, boolean>; // keyed by lowercase adapter address
  spentToday: Record<string, bigint>; // keyed by lowercase token address
};

export type Outcome =
  | { status: "Executed"; txHash: string; amountOut: bigint }
  | { status: "Queued"; txHash: string; id: bigint }
  | { status: "Rejected"; txHash: string; reason: ReasonName };

export interface ChainIO {
  name: string;
  chainId: number;
  vault: Addr;
  /** reads policy state from the policy contract */
  readState(tokens: Addr[], adapters: Addr[]): Promise<PolicyState>;
  quote(adapter: Addr, tokenIn: Addr, tokenOut: Addr, amountIn: bigint): Promise<bigint>;
  tokenBalance(token: Addr): Promise<bigint>;
  /** sends vault.propose(action) from the agent key and decodes the vault event */
  propose(action: Action): Promise<Outcome>;
  txUrl(hash: string): string;
}
