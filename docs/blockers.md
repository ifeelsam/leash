# Blockers

## Resolved: Tachi 1M gas per-tx cap vs vault size
Vault split into LeashVault (4.1KB) + LeashPolicy (4.0KB) + LeashLens (stateless reads, not deployed on Tachi yet). Vault impl deploys at 995,411 gas, just under the cap. Any new code in the vault or policy must be checked against the cap: `forge build --sizes` and keep runtime <= ~4.2KB.

## Resolved: Hedera deployment predates the split
Redeployed the split contracts on Hedera testnet (see `deployments/hedera-testnet.json`). Cost ~9.7 HBAR (deploy ~8.4, seed ~1.3). The agent key's HBAR was moved to the deployer to pay for it.

## OPEN: Hedera testnet HBAR is nearly gone
Deployer ~0.54 HBAR, agent ~0.28 HBAR. At ~1790 gwei an executed `propose` costs ~0.5 HBAR, a rejected one ~0.2, owner `approve` ~0.5, HCS message ~0.001. Running `normal`, `big` (+approve) and `manipulated` once needs ~2 HBAR on the agent and ~1 on the deployer/owner; re-running for the video needs ~15 HBAR total. Needs a faucet top-up (https://portal.hedera.com/faucet) at the deployer `0x2654F078B5490CABAdcA1ab5413Aabe9bC195ee2` and agent `0x1FbE00EA197812e3029B7793b5c03f940fe20799`.

## OPEN: ANTHROPIC_API_KEY is empty in .env.local
The agent's decisions come from a real LLM; no key, no `pnpm demo`. Add `ANTHROPIC_API_KEY=` to `.env.local` (never commit it).

## OPEN (needed for M4): ENS parent name, SEPOLIA_RPC_URL, Sepolia ETH
`ENS_PARENT` and `SEPOLIA_RPC_URL` are empty. The parent name must be registered by the owner on Sepolia; I will not invent one. Sepolia ETH is needed on the owner address `0x2654F078B5490CABAdcA1ab5413Aabe9bC195ee2` (setting records and creating subnames costs gas).

## Open: Tachi sats are tight
Deployer 4,157 and agent 8,958 sats. Each agent proposal costs 50-250 sats.

## Lesson: Seed.s.sol addresses on `--resume`
After a partially failed `forge script --resume`, the vault/policy addresses written to `deployments/*.json` came from the simulation and were wrong (the clone address depends on factory state at broadcast). The 10k tUSD went to a codeless address. Fixed by reading `VaultCreated` from the createVault receipt and re-minting. When re-deploying, do not use `--resume` for Seed; verify `demoVault` has code (`cast code`) before funding.
