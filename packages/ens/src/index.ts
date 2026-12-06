// ENSv2 (Sepolia) helpers for Leash agents: record schema, calldata builders, per-key permission, and a reader.
//
// VERIFIED against the *deployed* Sepolia contracts (selectors present in their bytecode, 2026-12-06) and against
// contracts-v2 at commit 07e55a05 (the deployment ens-cli targets). NOT the repo's main branch: main's resolver
// (`setText(bytes32,...)`, `authorizeTextRoles`) is different and is NOT what is deployed.
//
// Nothing here sends transactions. Builders return `{ to, data }` for the owner's wallet to sign.
import { createPublicClient, encodeAbiParameters, encodeFunctionData, getAddress, http, keccak256, namehash, parseAbi, stringToBytes, toHex, type Address, type Hex, type PublicClient } from "viem";
import { packetToBytes } from "viem/ens";
import { sepolia } from "viem/chains";
import { ensCoinType, hederaTestnet, tachiSignet } from "@leash/shared";

// ───────────── Sepolia deployment (https://docs.ens.domains/learn/deployments) ─────────────
export const SEPOLIA = {
  universalResolver: "0xeEeEEEeE14D718C2B47D9923Deab1335E144EeEe", // long-lived proxy; viem's sepolia chain already uses it
  rootRegistry: "0xb458d6a3a77919449d03e7a6903c26827c1ec43f",
  ethRegistry: "0xd4ebcbbdf463c9c45784603db0ddd499bc44a8b4",
  ethRegistrar: "0xf633e7fc17e2bbe0d0965d18ec1821dcb754a3d3",
  verifiableFactory: "0xda70306c98e97ece36f997a21368e53298572991",
  permissionedResolverImpl: "0x115eb53f0c60696633855f90b138178fb40b2b2c",
  userRegistryImpl: "0x0822d199699f0a9d378617817a1439663234a126",
} as const satisfies Record<string, Address>;

// ───────────── ABIs (the deployed shapes) ─────────────
export const resolverAbi = parseAbi([
  "function initialize((address account, uint256 roleBitmap)[] grants, bytes[] calls) external",
  "function setAddress(bytes name, uint256 coinType, bytes addressBytes) external",
  "function setText(bytes name, string key, string value) external",
  "function grantSetterRoles(bytes setter, address account) external returns (bool)",
  "function decodeSetter(bytes setter) external pure returns (bytes arg, uint256 resource, uint256 roleBitmap)",
  "function hasRoles(uint256 resource, uint256 roleBitmap, address account) external view returns (bool)",
  "function hasRootRoles(uint256 roleBitmap, address account) external view returns (bool)",
  "function revokeRoles(uint256 resource, uint256 roleBitmap, address account) external returns (bool)",
  "function multicall(bytes[] calls) external returns (bytes[] results)",
]);
export const factoryAbi = parseAbi([
  "function proxyLogic() external view returns (address)",
  "function deployProxy(address implementation, uint256 salt, bytes data) external returns (address)",
]);
export const registryAbi = parseAbi([
  "function register(string label, address owner, address registry, address resolver, uint256 roleBitmap, uint64 expires) external returns (uint256 tokenId)",
  "function setSubregistry(uint256 tokenId, address registry) external",
  "function setResolver(uint256 anyId, address resolver) external",
  "function getSubregistry(string label) external view returns (address)",
]);
export const userRegistryAbi = parseAbi(["function initialize((address account, uint256 roleBitmap)[] grants) external"]);

// ───────────── roles (PermissionedResolverLib / RegistryRolesLib) ─────────────
export const ROLE_SET_TEXT = 1n << 4n;
/** every role nibble set, the ens-cli default for an owner's resolver/registry */
export const ALL_ROLES = BigInt("0x" + "1".repeat(64));

// ───────────── Leash record schema ─────────────
export const KEYS = {
  description: "agent-context", // ENSIP-26
  chains: "leash.chains", // JSON {"<chainId>": {"vault": "0x..", "from": <startBlock>}}
  policy: "leash.policy", // compact JSON of the limits the owner published (the vault is the source of truth)
  hcs: "leash.hcs", // HCS topic id
  status: "leash.status", // written by the AGENT key only
} as const;

/** The only record the agent key may write. */
export const AGENT_WRITABLE_KEY = KEYS.status;

export type AgentConfig = {
  description: string;
  chains: Record<number, { vault: Address; from?: number }>;
  policy: Record<string, string | number>;
  hcsTopic: string;
  agentAddress: Address;
  hederaAddress?: Address;
  tachiAddress?: Address;
};

/** Owner-written records for an agent subname (everything except leash.status). */
export function ownerRecords(c: AgentConfig): { texts: [string, string][]; addrs: [number, Address][] } {
  return {
    texts: [
      [KEYS.description, c.description],
      [KEYS.chains, JSON.stringify(Object.fromEntries(Object.entries(c.chains).map(([id, v]) => [id, { vault: v.vault, ...(v.from ? { from: v.from } : {}) }])))],
      [KEYS.policy, JSON.stringify(c.policy)],
      [KEYS.hcs, c.hcsTopic],
    ],
    addrs: [
      [60, c.agentAddress],
      [ensCoinType(hederaTestnet.id), c.hederaAddress ?? c.agentAddress],
      ...(c.tachiAddress ? ([[ensCoinType(tachiSignet.id), c.tachiAddress]] as [number, Address][]) : []),
    ],
  };
}

// ───────────── encoding ─────────────
/** DNS wire format, the `name` argument of every PermissionedResolver setter. */
export const dnsEncode = (name: string): Hex => toHex(packetToBytes(name));

export const encodeSetText = (name: string, key: string, value: string): Hex =>
  encodeFunctionData({ abi: resolverAbi, functionName: "setText", args: [dnsEncode(name), key, value] });

export const encodeSetAddress = (name: string, coinType: number, address: Address): Hex =>
  encodeFunctionData({ abi: resolverAbi, functionName: "setAddress", args: [dnsEncode(name), BigInt(coinType), address] });

/** EAC resource id for one text key: keccak256(bytes(key)) (PermissionedResolverLib.resource(string)). */
export const textResource = (key: string): bigint => BigInt(keccak256(stringToBytes(key)));

export type Tx = { to: Address; data: Hex };

/** Default salt used by ens-cli and the contracts-v2 setup scripts: keccak256(abi.encode(keccak256("OwnedResolver"), owner, 0)). */
export const ownedResolverSalt = (owner: Address): bigint =>
  BigInt(keccak256(encodeAbiParameters([{ type: "bytes32" }, { type: "address" }, { type: "uint256" }], [keccak256(stringToBytes("OwnedResolver")), owner, 0n])));

/**
 * Deploy the owner's PermissionedResolver proxy through VerifiableFactory, optionally writing the first records in the
 * same transaction. Send from the owner. The proxy address is emitted by the factory; read it from the receipt or use
 * `ens resolver deploy <owner> --chain sepolia` to predict it.
 */
export function buildDeployResolver(owner: Address, name?: string, c?: AgentConfig): Tx {
  const calls: Hex[] = [];
  if (name && c) {
    const r = ownerRecords(c);
    for (const [k, v] of r.texts) calls.push(encodeSetText(name, k, v));
    for (const [coin, a] of r.addrs) calls.push(encodeSetAddress(name, coin, a));
  }
  const init = encodeFunctionData({ abi: resolverAbi, functionName: "initialize", args: [[{ account: owner, roleBitmap: ALL_ROLES }], calls] });
  return { to: SEPOLIA.verifiableFactory, data: encodeFunctionData({ abi: factoryAbi, functionName: "deployProxy", args: [SEPOLIA.permissionedResolverImpl, ownedResolverSalt(owner), init] }) };
}

/**
 * Let `agent` write ONLY `leash.status` on this resolver. `grantSetterRoles` takes an encoded setter call; only its key
 * argument is decoded, giving ROLE_SET_TEXT on resource keccak256("leash.status"). Send from the resolver admin (owner).
 */
export function buildGrantAgentStatus(resolver: Address, name: string, agent: Address): Tx {
  const setter = encodeSetText(name, AGENT_WRITABLE_KEY, "");
  return { to: resolver, data: encodeFunctionData({ abi: resolverAbi, functionName: "grantSetterRoles", args: [setter, agent] }) };
}

/** The agent's own status update (sent from the AGENT key). */
export const buildAgentStatusUpdate = (resolver: Address, name: string, status: string): Tx => ({ to: resolver, data: encodeSetText(name, KEYS.status, status) });

/** Register `label` in a (sub)registry you own, e.g. `dca` under the parent's UserRegistry. `expiry` in unix seconds. */
export function buildCreateSubname(registry: Address, label: string, owner: Address, resolver: Address, expiry: bigint, roleBitmap: bigint = ALL_ROLES): Tx {
  return {
    to: registry,
    data: encodeFunctionData({ abi: registryAbi, functionName: "register", args: [label, owner, "0x0000000000000000000000000000000000000000", resolver, roleBitmap, expiry] }),
  };
}

// ───────────── reads ─────────────
export const sepoliaClient = (rpcUrl?: string): PublicClient => createPublicClient({ chain: sepolia, transport: http(rpcUrl) }) as PublicClient;

/** True if `account` may write this text key (key-specific grant or root grant). Use to show the permission in the UI. */
export async function canWriteText(client: PublicClient, resolver: Address, account: Address, key: string): Promise<boolean> {
  const [scoped, root] = await Promise.all([
    client.readContract({ address: resolver, abi: resolverAbi, functionName: "hasRoles", args: [textResource(key), ROLE_SET_TEXT, account] }),
    client.readContract({ address: resolver, abi: resolverAbi, functionName: "hasRootRoles", args: [ROLE_SET_TEXT, account] }),
  ]);
  return scoped || root;
}

export type AgentProfile = {
  name: string;
  node: Hex;
  description?: string;
  chains: { chainId: number; vault: Address; fromBlock?: number }[];
  policy?: Record<string, string | number>;
  hcsTopic?: string;
  status?: string;
  addresses: { label: string; coinType: number; address?: Address }[];
};

/** Resolves everything about an agent from its ENS name. Throws if the name has no `leash.chains` record. */
export async function resolveAgent(client: PublicClient, name: string): Promise<AgentProfile> {
  const text = (key: string) => client.getEnsText({ name, key }).catch(() => null);
  const [description, chainsRaw, policyRaw, hcs, status] = await Promise.all([KEYS.description, KEYS.chains, KEYS.policy, KEYS.hcs, KEYS.status].map(text));
  if (!chainsRaw) throw new Error(`${name} has no ${KEYS.chains} record. Is it a Leash agent?`);
  const parsed = JSON.parse(chainsRaw) as Record<string, { vault: Address; from?: number }>;
  const coins = [{ label: "Ethereum", coinType: 60 }, { label: "Hedera", coinType: ensCoinType(hederaTestnet.id) }, { label: "Tachi", coinType: ensCoinType(tachiSignet.id) }];
  const addresses = await Promise.all(coins.map(async (c) => ({ ...c, address: ((await client.getEnsAddress({ name, coinType: BigInt(c.coinType) }).catch(() => null)) ?? undefined) as Address | undefined })));
  return {
    name, node: namehash(name), description: description ?? undefined,
    chains: Object.entries(parsed).map(([id, v]) => ({ chainId: Number(id), vault: getAddress(v.vault), fromBlock: v.from })),
    policy: policyRaw ? JSON.parse(policyRaw) : undefined, hcsTopic: hcs ?? undefined, status: status ?? undefined, addresses,
  };
}
