// Narration. ElevenLabs free quota is tiny and a line is never re-generated unless its text changes,
// so edit text here deliberately. scripts/vo.ts caches by text hash.
export type SceneDef = {
  id: string;
  /** minimum scene length in seconds (visual-only time included) */
  min: number;
  /** silence after the last line, seconds */
  tail: number;
  lines: string[];
};

export const SCENES: SceneDef[] = [
  {
    id: "cold",
    min: 11,
    tail: 1.2,
    lines: ["One bad decision is all it takes."],
  },
  {
    id: "logo",
    min: 9,
    tail: 1.5,
    lines: ["This is Leash.", "Spending limits for AI agents. Enforced by the chain, not the model."],
  },
  {
    id: "how",
    min: 20,
    tail: 1.2,
    lines: [
      "The owner sets the rules once. A vault holds the funds. The agent can only propose.",
      "Every limit lives in the contract. Per trade, per day, which tokens, which exchanges, slippage, cooldown.",
      "Thirty-three tests, fuzzed. No delegatecall. Exact-amount approvals.",
    ],
  },
  {
    id: "proof",
    min: 15,
    tail: 1.5,
    lines: ["Every rejection reason has its own test. The daily cap is fuzzed. All green."],
  },
  {
    id: "outcomes",
    min: 14,
    tail: 1.5,
    lines: ["Every proposal ends one of three ways. Executed. Queued for the owner. Or rejected, onchain, with the reason."],
  },
  {
    id: "agent",
    min: 17,
    tail: 1.2,
    lines: [
      "The agent reads live prices, computes signals in code, then asks the model to decide.",
      "Its reasoning is hashed, and logged to Hedera Consensus Service, before the transaction is sent.",
    ],
  },
  {
    id: "demo",
    min: 16,
    tail: 2.2,
    lines: ["A normal buy goes straight through.", "A large buy waits for the owner's approval.", "The owner reviews it, and approves."],
  },
  {
    id: "attack",
    min: 22,
    tail: 2.2,
    lines: [
      "The agent is compromised.",
      "The vault doesn't care.",
      "Rejected. Nothing moves. And the attempt stays onchain, forever.",
    ],
  },
  {
    id: "chains",
    min: 16,
    tail: 1.6,
    lines: [
      "Same contracts on Hedera, and on Tachi, Bitcoin signet. Every onchain action carries the hash of its reasoning.",
      "Allowed on Tachi. Rejected on Tachi. Both, onchain.",
    ],
  },
  {
    id: "everything",
    min: 15,
    tail: 1.6,
    lines: ["Everything the agent does is bounded, logged, and verifiable."],
  },
  {
    id: "close",
    min: 9,
    tail: 2.5,
    lines: ["Leash. Let your agent run. Not away."],
  },
];
