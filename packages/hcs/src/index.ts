// Hedera Consensus Service helpers: create a topic, submit a JSON message, read a topic from the mirror node.
import { AccountId, Client, PrivateKey, TopicCreateTransaction, TopicMessageSubmitTransaction } from "@hiero-ledger/sdk";

export const MIRROR_TESTNET = "https://testnet.mirrornode.hedera.com";
export const HASHSCAN = "https://hashscan.io/testnet";
/** HCS message limit per transaction; the SDK would chunk above it, we refuse so each log is one atomic message. */
export const MAX_MESSAGE_BYTES = 1024;

export function hederaClient(accountId = process.env.HEDERA_OPERATOR_ID, key = process.env.HEDERA_OPERATOR_KEY) {
  if (!accountId || !key) throw new Error("HEDERA_OPERATOR_ID / HEDERA_OPERATOR_KEY not set");
  const client = Client.forTestnet();
  client.setOperator(AccountId.fromString(accountId), PrivateKey.fromStringECDSA(key.replace(/^0x/, "")));
  return client;
}

export async function createTopic(client: Client, memo: string): Promise<string> {
  const tx = await new TopicCreateTransaction().setTopicMemo(memo).execute(client);
  const receipt = await tx.getReceipt(client);
  return receipt.topicId!.toString();
}

export type Submitted = { topicId: string; sequence: number; txId: string; hashscan: string };

export async function submit(client: Client, topicId: string, message: unknown): Promise<Submitted> {
  const body = typeof message === "string" ? message : JSON.stringify(message);
  if (Buffer.byteLength(body) > MAX_MESSAGE_BYTES) throw new Error(`HCS message ${Buffer.byteLength(body)}B > ${MAX_MESSAGE_BYTES}B`);
  const tx = await new TopicMessageSubmitTransaction().setTopicId(topicId).setMessage(body).execute(client);
  const receipt = await tx.getReceipt(client);
  const txId = tx.transactionId.toString();
  return { topicId, sequence: Number(receipt.topicSequenceNumber), txId, hashscan: `${HASHSCAN}/transaction/${txId}` };
}

export type TopicMessage = { sequence: number; consensusTimestamp: string; payer: string; json: any };

/** Reads and decodes all JSON messages of a topic (mirror node returns base64 bodies). Non-JSON messages are skipped. */
export async function readTopic(topicId: string, mirror = MIRROR_TESTNET, limit = 100): Promise<TopicMessage[]> {
  const out: TopicMessage[] = [];
  let url: string | null = `/api/v1/topics/${topicId}/messages?limit=${limit}&order=asc`;
  while (url) {
    const res = await fetch(mirror + url);
    if (!res.ok) throw new Error(`mirror node ${res.status} for ${url}`);
    const data: any = await res.json();
    for (const m of data.messages ?? []) {
      try {
        out.push({
          sequence: m.sequence_number,
          consensusTimestamp: m.consensus_timestamp,
          payer: m.payer_account_id,
          json: JSON.parse(Buffer.from(m.message, "base64").toString("utf8")),
        });
      } catch { /* skip non-JSON */ }
    }
    url = data.links?.next ?? null;
  }
  return out;
}

export const topicUrl = (topicId: string) => `${HASHSCAN}/topic/${topicId}`;
export const mirrorUrl = (topicId: string, mirror = MIRROR_TESTNET) => `${mirror}/api/v1/topics/${topicId}/messages`;
