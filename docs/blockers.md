# Blockers

## Resolved: Tachi 1M gas per-tx cap vs vault size
Vault split into LeashVault (4.1KB) + LeashPolicy (4.0KB) + LeashLens (stateless reads, not deployed on Tachi yet). Vault impl deploys at 995,411 gas, just under the cap. Any new code in the vault or policy must be checked against the cap: `forge build --sizes` and keep runtime <= ~4.2KB.

## Open: Hedera deployment predates the split
`deployments/hedera-testnet.json` holds the old single-contract vault. Redeploy with the split contracts before demo so both chains run identical code (needs ~9 HBAR on the deployer).

## Open: Tachi sats are tight
Deployer and agent hold only a few thousand sats each. Each agent proposal costs 50-250 sats. More signet sats may be needed for the demo and repeated runs.
