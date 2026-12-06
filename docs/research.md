# Leash research notes

Fetched 2026-12-06. Every fact has a source. `UNVERIFIED` = not found in docs; do not use until confirmed.

## Tachi (Bitcoin Signet EVM)

Sources: https://docs.tachibtc.com/evm, /tutorial, /rpc-reference. Not read: /api-reference, /vtxo-quickstart (TODO, likely holds tx format + faucet).

| Fact | Value |
|---|---|
| Chain ID | `0x54434849` ("TCHI") = **1413695561** (decimal computed by us, page gives hex only) |
| RPC signet | https://rpc-signet.tachibtc.com |
| RPC regtest | https://rpc-regtest.tachibtc.com |
| Explorer signet | https://signet.tachibtcscan.com (tx: `/tx/<hash>`) |
| Gas | paid in **sats from your VTXOs**. `gasPrice` in **millisats/gas**, min 1. Fee = `gasLimit * gasPrice / 1000` sats, rounded up |
| Max gas per tx | 1,000,000 |
| EVM rules | **Cancun** (no Prague). Foundry: `evm_version = "cancun"`. Solidity >= 0.8.30 defaults to Prague, so pin solc < 0.8.30 or set evm_version |
| Native value | No native BTC inside contracts. Any call/deploy sending value **fails**. Vault must be ERC-20 only. |
| Failed tx | still charged |
| Nonce | sign with `getEvmNonce` (raw `/tachi_nonce` is one higher) |
| `evmCall` rate limit | ~60/min per IP |
| EIP-712 | use `EVM_CHAIN_ID` 0x54434849 |
| Address | standard Ethereum address of same secp256k1 key |
| Deploy path documented | TS SDK `@tachibtc/tachi-sdk-ts`: `buildDeployTx` / `buildCallTx` (`gasPrice: 1n`). "You can also use bytecode from Foundry or Hardhat." |

**Tx submission is NOT standard EVM JSON-RPC** (source: /api-reference, /vtxo-quickstart, /evm, read 2026-12-06):
- Tachi tx spends VTXOs. SDK `@tachibtc/tachi-sdk-ts` (GitHub Packages, needs token with `read:packages`; install: `npm install @tachibtc/tachi-sdk-ts @noble/curves viem solc`).
- Build: `buildDeployTx({inputs, outputs, pubKey, nonce, gasLimit, gasPrice, initCode})`, `buildCallTx({..., to, data})`. Sign with **BIP-340 Schnorr** (`signEVMTx(tx, signer)`, digest from `evmSigHash`, `schnorr.sign` from @noble/curves). Send `client.sendEvmTx(tx)` (check `code === 0`), receipt `getEvmReceipt(hash)` (`status === 1`, `contract_address`).
- Reads: `evmCall` (like eth_call), `getEvmLogs` (like eth_getLogs, max 2000 blocks/call), `getEvmReceipt`, `getEvmNonce`, chain ID via `getNodeInfo().evm_chain_id`. No eth_* HTTP methods documented; root POST is a bitcoind proxy. **viem cannot talk to Tachi directly**; need a thin Tachi client wrapper in `packages/shared`.
- Gas: `gasPrice` millisats/gas, `MIN_GAS_PRICE = 1n`, `GAS_PRICE_UNIT = 1000n`. Simulate with `evmCall`, set `gasLimit = gas_used * 1.2`.
- Sample contract on signet: Counter `0x44569176fb95c275d3f7334327f12c9c795fe850`.
- Sats: no faucet documented. Deposit flow (tutorial): `BitcoinCoreRpcClient` on signet RPC, `createVault`, `depositToVault`, wallet must already hold signet BTC (source not documented). **Need signet BTC from user or Tachi team/Discord.** Quickstart VTXO step is regtest-only.
- Consequence: agent key on Tachi is a secp256k1 key signing Schnorr; the contract's `msg.sender` is that key's Ethereum-style address ("standard Ethereum address of same secp256k1 key"). Contracts themselves are plain Cancun Solidity.

**Open / UNVERIFIED:** faucet URL (page says only "deposit a few thousand sats" via a Taurus Vault flow), gas token name/decimals, tx type (legacy vs 1559), whether standard `eth_sendRawTransaction` works or all txs go through the SDK. **Risk:** `forge script --broadcast` may not work on Tachi; plan assumes Foundry compiles, a TS script deploys/calls via the Tachi SDK.

## Hedera testnet

| Fact | Value | Source |
|---|---|---|
| RPC (Hashio) | https://testnet.hashio.io/api (dev/testing only, restrictive limits) | docs.hedera.com/evm/tutorials/intermediate/json-rpc-connections/hashio.md |
| Chain ID | **296** (0x128) | same |
| Localnet chain ID | 298, relay http://localhost:37546 | docs.hedera.com/evm/development/json-rpc.md |
| HBAR units | Relay JSON-RPC value / balance / gasPrice: **18 decimals (weibar)**. Inside EVM `msg.value`, `address.balance`: **tinybar (8 dec)**. 1 tinybar = 1e10 weibar. Don't scale `msg.value` in contracts. Value < 1 tinybar rejected (-32602) | .../development/json-rpc.md, .../differences/hbar-decimals.md, .../development/gas-fees.md |
| Accounts | Use ECDSA keys. ED25519 does NOT work over JSON-RPC relay. Faucet auto-creates a hollow account for an EVM address | .../differences/accounts-and-keys.md, .../tools/foundry/setup.md |
| Faucet | https://portal.hedera.com/faucet (100 testnet HBAR) | learn/getting-started/testnet-faucet.md |
| HashScan tx | https://hashscan.io/testnet/transaction/<id> ; contract/topic patterns `/testnet/contract/..` `/testnet/topic/..` UNVERIFIED |  native/quickstart/javascript.md |
| Mirror REST | https://testnet.mirrornode.hedera.com ; topic msgs `/api/v1/topics/<topicId>/messages` (`?sequencenumber=gte:2`), `message` field **base64** | operators/mirror-node/index.md, native/tutorials/consensus/query-mirror-node.md |
| Mirror gRPC | testnet.mirrornode.hedera.com:443 | same |
| Gas | min gas charges eliminated (HIP-1249); per-tx cap e.g. 15M gas; Foundry sample shows ~720 gwei estimate. Legacy (type 0) txs accepted; types 3 and 4 rejected. Foundry `--legacy` not mentioned | .../development/gas-fees.md, .../development/deploying.md |
| Foundry deploy | `forge script ... --rpc-url testnet --broadcast`, `HEDERA_RPC_URL=https://testnet.hashio.io/api` | .../quickstart/deploy-with-foundry.md |
| Verify | `forge verify-contract ... --chain-id 296 --verifier sourcify --verifier-url https://sourcify.dev/server` | .../tools/foundry/setup.md |
| HCS | topic memo max 100 bytes; **message max 1024 bytes**; base fee ~$0.0001; topic with no submitKey is public | native/consensus/create-topic.md, submit-message.md |

**SDK package name conflict:** Hedera docs samples import from **`@hiero-ledger/sdk`** (`Client.forTestnet().setOperator(id, PrivateKey.fromStringECDSA(..))`), not `@hashgraph/sdk` as CLAUDE.md says. hedera-agent-kit-js also uses `@hiero-ledger/sdk`. Decision needed; check npm before M3. HCS decision JSON may exceed 1024 bytes: either keep JSON compact or chunk (SDK auto-chunks, default max 20 chunks).

**Hedera Agent Kit** (https://github.com/hashgraph/hedera-agent-kit-js): has HCS create-topic/submit tools, but is built on the Hedera SDK Client + operator key, not viem. Partial fit. **Decision: don't use**; call the SDK directly for HCS (~30 lines).
**Scaffold HBAR**: web dApp scaffolder (Hardhat/Foundry + Next.js + wagmi). Not an agent toolkit. Skip. Its `oracles` template mentions Pyth adapters.

## SaucerSwap testnet

Source: https://docs.saucerswap.finance/developers/contracts.md. Docs list **Hedera IDs only (0.0.x)**, no 0x addresses. Convert via mirror node `evm_address`.

- V1 Factory 0.0.9959, V1 Router (RouterV3) 0.0.19264, V1 RouterWithFee 0.0.4652955
- V2 Factory 0.0.1197038, V2 SwapRouter 0.0.1414040, V2 QuoterV2 0.0.1390002
- WHBAR contract 0.0.15057, WHBAR HTS token 0.0.15058, WhbarHelper 0.0.5286055
- SAUCE 0.0.1183558, xSAUCE 0.0.1418651. **No testnet USDC listed.**
- V1 interface: `swapExactTokensForTokens(uint amountIn, uint amountOutMin, address[] path, address to, uint deadline)`. V2: `exactInput(ExactInputParams{bytes path, address recipient, uint256 deadline, uint256 amountIn, uint256 amountOutMinimum})`.
- Tokens are HTS: recipient must be **associated** with output token or swap fails (`TOKEN_NOT_ASSOCIATED_TO_ACCOUNT`). Router needs allowance when input is not HBAR. Docs: must NOT interact directly with WHBAR contract, use WhbarHelper.
- **UNVERIFIED:** liquidity in any testnet pool (check mirror node), whether a contract (vault) can call the router, WhbarHelper ABI.
- **Plan:** MiniAMM first (M1). Probe SaucerSwap V1 SAUCE/WHBAR pool in M2; only add V2RouterAdapter (really V1 style) if liquidity + vault call works. Vault holding HTS tokens also needs association (contracts can associate via HTS precompile). Another reason ERC-20-style TestToken may be simpler on Hedera: deployed TestToken is a plain ERC-20, no association needed.

## ENS (Sepolia)

Source: https://docs.ens.domains/learn/deployments (page says Sepolia runs **ENSv2**; legacy ENSv1 "no longer in use").

ENSv2 Sepolia: RootRegistry `0xb458d6a3a77919449d03e7a6903c26827c1ec43f`, ETHRegistry `0xd4ebcbbdf463c9c45784603db0ddd499bc44a8b4`, ETHRegistrar `0xf633e7fc17e2bbe0d0965d18ec1821dcb754a3d3`, UniversalResolverV2 `0x24e1d8e068620b647ca097f961a61055f4f42d72`, PublicResolverV2 `0xdc4a563d00f5c3012b699794eb9e13a561be386f`, PermissionedResolverImpl `0x115eb53f0c60696633855f90b138178fb40b2b2c`, ENSV1Resolver `0x322b7581ca210a69c6d0e0d7c88a7688d2789cb0`, ENSV2Resolver `0x1cf3989ed3e5ec3cb1d731fc3777323813b61acf`, VerifiableFactory `0xda70306c98e97ece36f997a21368e53298572991`, UserRegistryImpl `0x0822d199699f0a9d378617817a1439663234a126`, WrapperRegistryImpl `0xbe768b63e5fbbfbb0ae97e9064e0002df8001880`, MigrationHelper `0xa8f86ee5cdd28703bd876f3a8c10b1de70f36899`.
Legacy Sepolia (v1): Registry `0x00000000000C2E074eC69A0dFb2997BA6C7d2e1e`, NameWrapper `0x0635513f179D50A207757E05759CbD106d7dFcE8`, PublicResolver `0xE99638b40E4Fff0129D56f03b55b6bbC4BBE49b5`.
Enhanced Access Control: described as a role-based permission system (https://docs.ens.domains/ensv2/overview); **no standalone address**. Likely in PermissionedRegistry/PermissionedResolver roles. **UNVERIFIED:** exact role API for "agent may edit only text key X". Need to read the contracts-v2 source (ensdomains/contracts-v2) in M4. README of ens-cli points at "October 1, 2026 contracts-v2 deployment", different commit than deployments page. Re-check which is current before M4.

**Record keys (exact):**
- ENSIP-26 (https://docs.ens.domains/ensip/26, draft): `agent-context` (free text/JSON/MD), `agent-endpoint[mcp|a2a|web]` (URL, ipfs:// ok).
- ENSIP-25 (https://docs.ens.domains/ensip/25, draft): `agent-registration[<registry ERC-7930 addr>][<agentId>]` = non-empty string, SHOULD be `"1"`.
- ENSIP-28 (https://docs.ens.domains/ensip/28, draft): `accounts[<chainId decimal>]` = `abi.encode(address...)`; optional `accounts-chains` = `abi.encode(uint256...)`; proof key `accounts[<chainId>][<lowercase account>]` = `abi.encode(uint256 expiresAt, bytes signature)`. EIP-712 domain `{name:"ENS Name Owned Accounts", version:"1", chainId: <chain of records>}` (no verifyingContract), struct `Consent(bytes32 node, uint256 accountChainId, address account, uint256 expiresAt)`. Sepolia domain separator `0x0e8de794261382cbb6e04b05bebc36d7e32e3461ee7f992d81fb7236a1419cd6`.
- ENSIP-31 (https://docs.ens.domains/ensip/31, draft): `payment-preference` (ENSIP-24 data record) = concatenated ERC-7930 v1 interoperable addresses.
- ENSIP-11 (final): `coinType = (0x80000000 | chainId) >>> 0`. **Hedera 296 -> 2147483944 (0x80000128). Tachi 1413695561 -> 3561179209 (0xD4434849)** (computed by us; chain ID fits 31 bits).
- Ours (prefix `leash.`): `leash.policy`, `leash.hcs`, `leash.status`.
- ENSIP-25/26/28/31 are all **draft**; client support is not guaranteed. Dashboard must parse them itself.

**ens-cli** (https://github.com/ensdomains/ens-cli): experimental, not on npm, install from pkg.pr.new. Useful commands: `ens subname create`, `ens set text`, `ens set batch`, `ens subregistry deploy`, `ens resolver deploy`. Write cmds output unsigned calldata `{to,data,value}`. Use as reference for calldata; don't depend on it in product code.

## Price source (agent live data)

- Pyth Hermes docs URL https://hermes.pyth.network/docs returned **404**. Base URL, endpoints, rate limits, BTC/USD and HBAR/USD feed IDs all **UNVERIFIED**. Pyth page says feed IDs are available via symbols API `https://pyth.dourolabs.app/v1/symbols` (field `hermes_id`); not yet fetched.
- **TODO before M3:** pick one keyless source (Pyth Hermes or Hyperliquid info API) and verify endpoint + response shape by an actual request. Also need history for moving average and volatility (Pyth benchmarks or Hyperliquid candleSnapshot).

## Toolchain on this machine

node v24.10.0, pnpm 10.33.2, git 2.50.1. **forge / anvil missing** (need Foundry install). Directory is not a git repo yet.

## Blockers / risks (summary, mirror in blockers.md when it exists)

1. Tachi may not accept standard `eth_sendRawTransaction`; no faucet documented. Must read /api-reference + /vtxo-quickstart before M2.
2. Tachi: Cancun + no native value + 1M gas/tx. Pin Solidity <= 0.8.29 or set evm_version=cancun for both chains. Clone (EIP-1167) fine.
3. Hedera SDK package name (`@hiero-ledger/sdk` vs `@hashgraph/sdk`).
4. SaucerSwap testnet liquidity unknown, HTS association needed. MiniAMM is baseline.
5. ENS EAC role API unclear; draft ENSIPs.
6. Price source unverified.

## Tachi funding + deploy flow (verified against SDK packages 2026-12-06)

- Packages are on **public npm**: `@tachibtc/tachi-sdk-ts@0.3.0`, `@tachibtc/taurus-vault-core@0.4.1`, `@tachibtc/taurus-wallet-aggregator@0.4.5`. No GitHub token needed.
- Signet network string: `"signet"` (`getNetwork("signet")`). Wallet derivation is **mnemonic only** (`Keystore.fromMnemonic(m, "", net, "p2wpkh", account)`), so Tachi keys are derived from `TACHI_MNEMONIC` (account 0 = deployer, 1 = agent), not from the Hedera raw keys.
- L1 signet sats at a normal address are NOT gas. Flow: `createVault` -> `depositToVault` (L1 tx) -> DEPOSIT TachiTx (`buildTachiTxDeposit`, `signTachiTx`, `broadcastTachiTx` to `/tachi_txBroadcastSync`) -> `waitForVtxoCommit`. Then the VTXO id is an `inputs` entry for `buildDeployTx` / `buildCallTx`.
- Tx limits from SDK constants: `MAX_GAS_PER_EVM_CALL = 1,000,000`, `MAX_EVM_INIT_CODE_SIZE = 49152`, `MIN_GAS_PRICE = 1` millisat/gas, `GAS_PRICE_UNIT = 1000`. Fee API `getFeeEstimate()` reports `min_gas_price: 1`.
- The 1000 sats sent to the raw-key p2wpkh addresses (tb1qlmhs..., tb1qym8p...) are stranded unless swept with the raw keys. Ignore them.
- **Contract size problem:** 1M gas/tx at 200 gas/byte means runtime <= ~4.3KB. Current LeashVault runtime is 10.4KB (9.0KB with via_ir, runs=1). Not deployable on Tachi as-is. See docs/blockers.md.

## Verified during M3/M5 (2026-12-06)

- **Price source:** Hyperliquid info API, keyless. `POST https://api.hyperliquid.xyz/info` `{"type":"candleSnapshot","req":{"coin":"BTC","interval":"1h","startTime":<ms>}}` returns candles `{t,T,s,i,o,c,h,l,v,n}`. Used for price, 24h MA and realized vol (`packages/agent/src/prices.ts`). Replaces the unverified Pyth plan.
- **Hedera SDK:** `@hiero-ledger/sdk` 2.91.0 (published 2026-11) is the maintained package; `@hashgraph/sdk` is at 2.81.0 (2026-03). We use `@hiero-ledger/sdk`.
- **HCS:** topic memo is immutable without an admin key; we create topics with no admin/submit key. Mirror node: `https://testnet.mirrornode.hedera.com/api/v1/topics/<id>/messages` (base64 bodies, CORS open). Contract logs: `/api/v1/contracts/<addr>/results/logs`. JSON-RPC `eth_getLogs` on Hashio is limited to a 7-day window, so the dashboard uses the mirror node.
- **Tachi reads from a browser:** CORS is open (`access-control-allow-origin: *`). Endpoints: `POST /tachi_evmCall`, `GET /tachi_evmReceipt?hash=`, `GET /tachi_evmLogs?address=&from_height=&to_height=` (max 2000 blocks per call, returns `tx_hash`, `height`), `GET /tachi_status` (`result.sync_info.latest_block_height`). Blocks are ~1s.
- **Hedera gas cost:** ~1790 gwei; executed propose ~0.5 HBAR, rejected ~0.2.
- **ENSv2 Enhanced Access Control, DEPLOYED Sepolia version (supersedes the main-branch notes):** contracts-v2 `main` differs from what is deployed (ens-cli targets commit `07e55a05`; selectors below were confirmed in the deployed bytecode on 2026-12-06). Resolver impl `0x115eb53f…`: `setText(bytes dnsName, string key, string value)`, `initialize((address account,uint256 roleBitmap)[] grants, bytes[] calls)`, `grantSetterRoles(bytes setter, address account)`, `hasRoles(resource, roleBitmap, account)`. There is NO `authorizeTextRoles` and `setText(bytes32,...)` in the deployed resolver. Per-key permission: `grantSetterRoles(abi.encodeCall(setText,(name,"leash.status","")), agent)` gives `ROLE_SET_TEXT` (1<<4) on resource `keccak256(bytes(key))`; owner has the root grant for every key. Resolver instances are proxies from VerifiableFactory `0xda70306c…` `deployProxy(impl, salt, initData)` (default salt `keccak256(abi.encode(keccak256("OwnedResolver"), owner, 0))`). Subnames: `register(label, owner, registry, resolver, roleBitmap, expires)` on the parent's (User)registry; a parent needs a subregistry first. ens-cli (`ens subregistry deploy`, `ens subname create`, `ens resolver deploy`) emits the same calldata. Registration is paid in an ERC-20 (`ens price`). Code: `packages/ens`.
- **ENS records the dashboard reads:** `agent-context` (ENSIP-26), `leash.chains` (JSON `{chainId:{vault,from}}`), `leash.policy`, `leash.hcs`, `leash.status`, `addr` for coin types 60 / 2147483944 / 3561179209.
