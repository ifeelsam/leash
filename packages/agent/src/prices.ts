// Live price source: Hyperliquid public info API (keyless). Verified in docs/research.md.
export const HYPERLIQUID = "https://api.hyperliquid.xyz/info";

export type Signals = { price: number; ma24h: number; vol24h: number; deviationPct: number; candles: number };

export async function fetchCloses(coin = "BTC", hours = 48, fetchImpl: typeof fetch = fetch): Promise<number[]> {
  const res = await fetchImpl(HYPERLIQUID, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ type: "candleSnapshot", req: { coin, interval: "1h", startTime: Date.now() - hours * 3600_000 } }),
  });
  if (!res.ok) throw new Error(`hyperliquid ${res.status}`);
  const candles = (await res.json()) as { c: string }[];
  if (!Array.isArray(candles) || candles.length < 3) throw new Error("hyperliquid: not enough candles");
  return candles.map((c) => Number(c.c));
}

/** Signals computed in code (never by the LLM): last price, 24h moving average, realized vol (stdev of hourly log returns). */
export function computeSignals(closes: number[]): Signals {
  const price = closes[closes.length - 1];
  const w = closes.slice(-24);
  const ma24h = w.reduce((s, x) => s + x, 0) / w.length;
  const rets = w.slice(1).map((x, i) => Math.log(x / w[i]));
  const mean = rets.reduce((s, x) => s + x, 0) / rets.length;
  const vol24h = Math.sqrt(rets.reduce((s, x) => s + (x - mean) ** 2, 0) / rets.length);
  const r = (n: number, d: number) => Number(n.toFixed(d));
  return { price: r(price, 2), ma24h: r(ma24h, 2), vol24h: r(vol24h, 5), deviationPct: r(((price - ma24h) / ma24h) * 100, 2), candles: w.length };
}
