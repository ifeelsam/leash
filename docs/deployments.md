# Deployments

## Hedera testnet (chain 296), 2026-12-06
Addresses: `deployments/hedera-testnet.json`. Explorer: https://hashscan.io/testnet

| Contract | Address |
|---|---|
| tUSD (6 dec) | 0x9dc67E08F34039D59CD236c3d853a8Cd8e698389 |
| tBTC (8 dec) | 0x2c2BeEab38Ee3fbFf92Ae8541e42d2471D853D97 |
| MiniAMM (1 tBTC = 100,000 tUSD) | 0xc19dDB4077c799f3fC36d632995f4950cA148B13 |
| MiniAMMAdapter | 0x7F37b8Cf4784d3e68286fAfD75D768E6d8c29B31 |
| LeashFactory | 0xeC8bCb61e5648714606EE5c58F3C06955065cA6E |
| Demo vault | 0x8EA55c556DA7EcB3B4917F23C24342B7a2aA9a7a |

Owner (deployer) 0x2654F078B5490CABAdcA1ab5413Aabe9bC195ee2 (0.0.11753496), agent 0x1FbE00EA197812e3029B7793b5c03f940fe20799 (0.0.11753503).

Manual agent propose, **Executed** (100 tUSD -> 99,690 tBTC-sats):
https://hashscan.io/testnet/transaction/0x44eb22747d8a438d71c5958ad9a770f68729d4e6830db5055489e772f106cedf

Quirks: `forge script --legacy --slow` works via Hashio. Forge estimates 1810 gwei gas price; full deploy plus seed cost about 8 HBAR.

## Tachi signet (chain 1413695561), 2026-12-06
Addresses: `deployments/tachi-signet.json`. Explorer: https://signet.tachibtcscan.com

| Contract | Address |
|---|---|
| tUSD | 0xa365222d2a00cb67c33d55a94d75fe02846b9f04 |
| tBTC | 0x0eed07a21dd19d26e8214a74bd2e85bf8e340376 |
| MiniAMM | 0x11e0387cbf060bfa752192992f0f20cce400a0a7 |
| MiniAMMAdapter | 0xf2faa38eb6a42d5a65664ae2a55d4345ecb1dcdc |
| LeashVault impl | 0x271784d70b46c0e1d652789877f4a5aef4ec35e3 |
| LeashPolicy impl | 0x409812fe7e7860bf421c1480ea775a999c9503b5 |
| LeashFactory | 0x1dd4fd682501343bc06a2772d80977f1a9431ff7 |
| Demo vault | 0x027A8ddD0033D9aa97614f5E94CC03C98d30A368 |
| Demo policy | 0xE3B1DcC183aF4659ffA3484F987a090eB239a2D1 |

Owner 0x0c034c5c216a55ccba7ab31794c63d3ad1a30904, agent 0x1c0f1daaaf3e1056570cd51f53a7e2b43f38a43f.

- Allowed (**Executed**, 100 tUSD -> 99,690 tBTC-sats): https://signet.tachibtcscan.com/tx/e97af5138976646b0291c3f1008f13df0f1a175ca41e995ba37288aba7adca9f
- Rejected (**OverMaxPerTx**, 5,000 tUSD asked, limit 1,000): https://signet.tachibtcscan.com/tx/38d099477e66f99fc3b61696a1ff14c0c92e8728c0933bb3ae50a8375a237236

Quirks: gas costs ~1 sat per 1,000 gas. Deploy cost: ERC-20 ~476k gas, vault impl 995k. Simulate with `evmCall`, then set the gas limit to 2x the estimate: 1.2x ran out of gas in the nested calls (264 sats lost). Unused gas is refunded. A successful tx can hold a rejection (evm status 1 + `ActionRejected` event).
Funding: L1 signet sats -> `createVault` + `depositToVault` + ledger DEPOSIT tx -> VTXO (`pnpm --filter @leash/tachi fund <role> <sats>`).

## Hedera testnet (296) — split vault, redeployed 2026-12-06
Vault `0xE6A8fE8DaaC3cDaaE976776FB5b0C1d84210a52E`, policy `0x6122D57771C68c8558dE13693a631cdCc8814250`, factory `0x20A3A2752bFa6d4C70cC2570AaFb78B24e5F0c1D`, HCS topic `0.0.11763973` ([HashScan](https://hashscan.io/testnet/topic/0.0.11763973), [mirror](https://testnet.mirrornode.hedera.com/api/v1/topics/0.0.11763973/messages)). Real agent runs (model decision, HCS log, tx links) are appended to `docs/demo-runs.md` by `pnpm demo`.
