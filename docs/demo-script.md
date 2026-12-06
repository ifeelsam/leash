# Demo video script (current cut 3:13, limit 5:00; scenes: cold, logo, how, proof, outcomes, agent, demo, attack, chains, ens, fleet, everything, close)

Source of truth is `video/src/script.ts`; scene timings come from the generated audio.

| Scene | ~Time | Shows | Narration |
|---|---|---|---|
| cold | 0:00 | agent terminal, fake headline, model orders a 5,000 tUSD buy | "An AI agent with a wallet will believe anything. One fake headline, and it spends five times its limit." |
| logo | 0:17 | mark draws, wordmark, tagline | "This is Leash. Spending limits for AI agents. Enforced by the chain, not the model." |
| how | 0:29 | owner → LeashVault/LeashPolicy ← agent; rules; test badges | owner sets rules, vault holds funds, agent only proposes; every limit in the contract; 33 tests, fuzzed, no delegatecall |
| outcomes | 1:01 | Executed / Queued / Rejected, 8 reasons | "Every proposal ends one of three ways…" |
| agent | 1:23 | 7-step loop, decision JSON, keccak256, HCS | "The agent reads live prices, computes signals in code, then asks the model…" |
| demo | 1:51 | dashboard: normal buy executes; large buy queued, owner approves | "A normal buy goes straight through. A large buy waits for the owner's approval." |
| attack | 2:17 | injected headline, model falls for it, vault rejects (OverMaxPerTx) | "Now, the attack…" |
| chains | 2:53 | Hedera + Tachi, hash match | "Same contracts on Hedera, and on Tachi…" |
| ens | 3:15 | ENS records, agent can write leash.status only | "Every agent is an ENS name…" |
| close | 3:35 | logo, tagline, tracks | "Leash. Let your agent run. Not away." |

Before recording the final cut: swap `DEMO` values in `video/src/data.ts` for real ones (HCS topic, ENS parent + records, agent addresses, queued/approved tx), then re-time.
