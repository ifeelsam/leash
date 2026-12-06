import { describe, expect, it } from "vitest";
import { Breaker, withBackoff } from "./breaker";

describe("breaker", () => {
  it("opens after max consecutive failures and closes after the cooldown", () => {
    let t = 0;
    const b = new Breaker(3, 1000, () => t);
    b.failure(); b.failure();
    expect(b.open).toBe(false);
    b.failure();
    expect(b.open).toBe(true);
    expect(b.waitMs).toBe(1000);
    t = 1000;
    expect(b.open).toBe(false);
  });
  it("a success resets the failure count", () => {
    const b = new Breaker(2, 1000, () => 0);
    b.failure(); b.success(); b.failure();
    expect(b.open).toBe(false);
  });
  it("withBackoff retries then succeeds, and throws after the last try", async () => {
    let n = 0;
    expect(await withBackoff(async () => { if (++n < 3) throw new Error("x"); return "ok"; }, 3, 1)).toBe("ok");
    await expect(withBackoff(async () => { throw new Error("boom"); }, 2, 1)).rejects.toThrow("boom");
  });
});
