# Blockers

## Tachi: LeashVault does not fit the 1M gas per-tx cap (open)
- Vault runtime 10.4KB; impl deploy ~2.1M gas; factory (deploys vault in its constructor) 2.7M gas. Cap is 1,000,000 gas per tx.
- Plan: (1) measure real deploy cost with a tiny contract once sats exist, (2) if code-deposit is 200 gas/byte, split vault into two contracts that call each other (funds+swap, policy+spend tracking), each < ~4KB, no delegatecall. Factory takes an implementation address instead of deploying it.
- Needs a funded Tachi VTXO first.

## Tachi: funding needs mnemonic wallet + more sats (open)
- Deposit SDK takes mnemonics only. Using `TACHI_MNEMONIC` (acct 0 deployer, acct 1 agent). Need >= ~20k signet sats at the deployer address, a few k at the agent. A deploy suite is roughly 5k+ gas-sats plus L1 deposit fee.
- No signet faucet documented by Tachi.
