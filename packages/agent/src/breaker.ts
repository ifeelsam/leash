/** Circuit breaker for the agent loop: after `maxFailures` consecutive errors, stop acting until `cooldownMs` has passed. */
export class Breaker {
  private failures = 0;
  private openedAt: number | null = null;
  constructor(private maxFailures = 3, private cooldownMs = 10 * 60_000, private now: () => number = Date.now) {}

  get open(): boolean {
    if (this.openedAt !== null && this.now() - this.openedAt >= this.cooldownMs) { this.openedAt = null; this.failures = 0; } // half-open: try again
    return this.openedAt !== null;
  }
  success() { this.failures = 0; }
  failure() { if (++this.failures >= this.maxFailures) this.openedAt = this.now(); }
  /** ms until the breaker closes (0 if closed) */
  get waitMs(): number { return this.openedAt !== null ? Math.max(0, this.cooldownMs - (this.now() - this.openedAt)) : 0; }
}

/** Retry an async call with exponential backoff (RPC flakiness). */
export async function withBackoff<T>(f: () => Promise<T>, tries = 3, baseMs = 1000): Promise<T> {
  for (let i = 0; ; i++) {
    try { return await f(); } catch (e) { if (i >= tries - 1) throw e; await new Promise((r) => setTimeout(r, baseMs * 2 ** i)); }
  }
}
