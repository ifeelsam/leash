# Prize form answers (ETHGlobal submission)

Code links are permalinks at commit `92b332f` on https://github.com/ifeelsam/leash (pushed). Ratings are suggestions from building against each stack; change them if your experience differs.

## Tachi: Best Agentic App on Bitcoin

**Why you're applicable (min 20 chars)**
Leash is a guarded agentic DeFi app on Tachi Bitcoin Signet. An AI agent proposes swaps, and a contract on Tachi (LeashPolicy + LeashVault) enforces the spending limit, allow-listed tokens and exchanges, slippage and an approval threshold. A rejected action does not revert: it emits `ActionRejected` with a reason and moves no funds. We deployed the vault, policy and factory on Tachi and ran a real allowed action (Executed), a real queued-for-approval action, and real rejected actions (OverMaxPerTx), all driven by the agent. Each action carries the keccak256 of the agent's logged reasoning as `decisionHash`, so the decision can be verified independently.

**Link to the line of code where the tech is used**
https://github.com/ifeelsam/leash/blob/92b332f/packages/tachi/src/client.ts#L34-L35
(Schnorr-signs and broadcasts the agent's `propose` call on Tachi.) The rule enforcement itself: https://github.com/ifeelsam/leash/blob/92b332f/contracts/src/LeashPolicy.sol#L122

**How easy is it to use the API / Protocol? (1 very difficult, 10 very easy)**
6

**Additional feedback for the sponsor (min 30 chars)**
What worked: the TS SDK (`buildCallTx`, `signEVMTx`, `evmCall`, `getEvmReceipt`) did what it says, unused gas is refunded, and the node's HTTP API has open CORS, so a browser dashboard can read vault state and `tachi_evmLogs` directly. What was hard: Tachi is not eth_* JSON-RPC, so viem/foundry cannot send transactions and we had to write a thin client. Funding takes several steps (vault, deposit, ledger tx, wait for VTXO) and no faucet is documented. The ~200 gas per deployed byte under the 1M gas cap limits runtime code to about 4.2KB; our vault did not fit and we had to split it into two contracts, and a size-cap note in the EVM docs would have saved hours. The docs mention `getEvmLogs` but SDK 0.3.0 has no such method; we found `/tachi_evmLogs?from_height=&to_height=` (max 2000 blocks) by probing. A failed tx still costs sats, which is fair but worth stating early.

## Hedera: Smartest DeFi Agent

**Why you're applicable (min 20 chars)**
Leash is a DeFi agent on Hedera testnet whose limits are enforced onchain, not by the LLM. The agent reads live BTC price data (Hyperliquid), computes a 24h moving average and volatility in code, and asks a Claude model for a structured decision. It then logs the decision JSON to a Hedera Consensus Service topic BEFORE acting, sends `propose` to the vault, and logs the outcome to HCS afterwards. We ran real Executed, Queued (then owner-approved) and Rejected actions on Hedera testnet, and every logged decision re-hashes to the `decisionHash` the vault emitted. Guardrails: spending limits, a human approval threshold, pause, and an immutable audit trail.

**Link to the line of code where the tech is used**
https://github.com/ifeelsam/leash/blob/92b332f/packages/hcs/src/index.ts#L27
(submits the agent's decision to an HCS topic.) Where the agent logs before acting: https://github.com/ifeelsam/leash/blob/92b332f/packages/agent/src/agent.ts#L150

**How easy is it to use the API / Protocol? (1 very difficult, 10 very easy)**
7

**Additional feedback for the sponsor (min 30 chars)**
HCS and the mirror node were the easiest part: create a topic, submit JSON, read it back (base64) with open CORS, which made the "verify this decision" view simple. Friction: the SDK package name is confusing (`@hashgraph/sdk` at 2.81 vs `@hiero-ledger/sdk` at 2.91, and the docs and agent kit mix them); the 1024-byte HCS message cap forced us to compact decision records; Hashio `eth_getLogs` rejects ranges over 7 days, so we read events from the mirror node instead; JSON-RPC value is in weibar while `msg.value` in the EVM is tinybar. Gas at ~1,790 gwei makes a full contract deploy cost about 9 HBAR, and the faucet needs a login and runs out fast when iterating, so a higher or scriptable testnet allowance would help hackathon builders a lot.

## ENS: Best Integration of AI Agents with ENSv2

**Not built yet.** ENS records, the agent subname and the per-record permission have not been created, because the parent name has not been registered. Do not submit text claiming otherwise. Either skip this prize or submit after M4 is done. When it is done, the answer can say:

- Why: each agent is an ENS subname on Sepolia whose records publish its identity (agent-context), vault addresses per chain, policy summary, HCS topic and live status. The owner controls all records; the agent is delegated write access to only `leash.status` through ENSv2 Enhanced Access Control (`PermissionedResolver.authorizeTextRoles`), and its attempt to edit `leash.policy` is refused. The dashboard resolves everything from the name.
- Code link (implemented, not yet executed onchain): https://github.com/ifeelsam/leash/blob/36fa49f/packages/ens/src/index.ts#L131-L134 (`buildGrantAgentStatus`: grants the agent key write access to only `leash.status` via the deployed resolver's `grantSetterRoles`). Reader: https://github.com/ifeelsam/leash/blob/36fa49f/packages/ens/src/index.ts#L171
- Feedback worth giving (already true): ENSv2 resolver/registry flow needs several deploy steps (subregistry, resolver proxy, subname), registration is paid in an ERC-20, and the ens-cli preview and the contracts-v2 source were the only usable references for per-record permissions.
