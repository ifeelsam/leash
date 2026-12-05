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
