import { decodeFunctionData, keccak256, stringToBytes, toBytes } from "viem";
import { describe, expect, it } from "vitest";
import { ALL_ROLES, KEYS, ROLE_SET_TEXT, SEPOLIA, buildCreateSubname, buildDeployResolver, buildGrantAgentStatus, dnsEncode, encodeSetText, ownerRecords, ownedResolverSalt, resolverAbi, registryAbi, factoryAbi, textResource } from "./index";

const OWNER = "0x2654F078B5490CABAdcA1ab5413Aabe9bC195ee2" as const;
const AGENT = "0x1FbE00EA197812e3029B7793b5c03f940fe20799" as const;
const cfg = { description: "Smart DCA agent", chains: { 296: { vault: OWNER, from: 0 }, 1413695561: { vault: AGENT, from: 5 } }, policy: { maxPerTx: 1000 }, hcsTopic: "0.0.1", agentAddress: AGENT };

describe("ens helpers", () => {
  it("dns-encodes names", () => expect(dnsEncode("dca.example.eth")).toBe("0x03646361076578616d706c650365746800"));
  it("resource for a key is keccak256(key)", () => expect(textResource("leash.status")).toBe(BigInt(keccak256(stringToBytes("leash.status")))));
  it("setText encodes the deployed (bytes,string,string) shape", () => {
    const d = decodeFunctionData({ abi: resolverAbi, data: encodeSetText("dca.example.eth", KEYS.status, "ok") });
    expect(d.functionName).toBe("setText");
    expect(d.args).toEqual([dnsEncode("dca.example.eth"), "leash.status", "ok"]);
  });
  it("grant is scoped to leash.status only", () => {
    const tx = buildGrantAgentStatus(OWNER, "dca.example.eth", AGENT);
    const d: any = decodeFunctionData({ abi: resolverAbi, data: tx.data });
    expect(d.functionName).toBe("grantSetterRoles");
    expect(d.args[1]).toBe(AGENT);
    const inner: any = decodeFunctionData({ abi: resolverAbi, data: d.args[0] });
    expect(inner.args[1]).toBe(KEYS.status); // the key the role is derived from
    expect(ROLE_SET_TEXT).toBe(16n);
  });
  it("deploy goes through the verifiable factory with initial records", () => {
    const tx = buildDeployResolver(OWNER, "dca.example.eth", cfg);
    expect(tx.to.toLowerCase()).toBe(SEPOLIA.verifiableFactory);
    const d: any = decodeFunctionData({ abi: factoryAbi, data: tx.data });
    expect(d.args[0].toLowerCase()).toBe(SEPOLIA.permissionedResolverImpl);
    expect(d.args[1]).toBe(ownedResolverSalt(OWNER));
    const init: any = decodeFunctionData({ abi: resolverAbi, data: d.args[2] });
    expect(init.args[0][0]).toEqual({ account: OWNER, roleBitmap: ALL_ROLES });
    expect(init.args[1].length).toBe(4 + 2); // 4 texts + 2 addresses (eth + hedera)
  });
  it("owner records never include leash.status", () => expect(ownerRecords(cfg).texts.map(([k]) => k)).not.toContain(KEYS.status));
  it("subname registration targets the registry", () => {
    const tx = buildCreateSubname(OWNER, "dca", OWNER, AGENT, 1900000000n);
    const d: any = decodeFunctionData({ abi: registryAbi, data: tx.data });
    expect(d.functionName).toBe("register");
    expect(d.args[0]).toBe("dca");
  });
  it("packet bytes helper agrees", () => expect(toBytes("a").length).toBe(1));
});
