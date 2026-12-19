/**
 * 回数の制限(rate-limit.ts)のテスト。
 */
import { beforeEach, describe, expect, it } from "vitest";
import { consumeRateLimit, resetRateLimits } from "./rate-limit";

beforeEach(resetRateLimits);

describe("consumeRateLimit", () => {
  it("上限までは通し、超えたら止める", () => {
    for (let i = 0; i < 3; i++) {
      expect(consumeRateLimit("a", 3, 60_000, 1000 + i)).toBe(true);
    }
    expect(consumeRateLimit("a", 3, 60_000, 1010)).toBe(false);
  });

  it("時間がたてば、また使える", () => {
    for (let i = 0; i < 3; i++) consumeRateLimit("a", 3, 60_000, 1000);
    expect(consumeRateLimit("a", 3, 60_000, 1000 + 59_999)).toBe(false);
    expect(consumeRateLimit("a", 3, 60_000, 1000 + 60_000)).toBe(true);
  });

  it("人(キー)ごとに、別々に数える", () => {
    for (let i = 0; i < 3; i++) consumeRateLimit("a", 3, 60_000, 1000);
    expect(consumeRateLimit("b", 3, 60_000, 1000)).toBe(true);
  });

  it("止められた分は、数えない(待てば、すぐ戻る)", () => {
    for (let i = 0; i < 3; i++) consumeRateLimit("a", 3, 60_000, 1000);
    for (let i = 0; i < 10; i++) consumeRateLimit("a", 3, 60_000, 2000);
    expect(consumeRateLimit("a", 3, 60_000, 1000 + 60_000)).toBe(true);
  });
});
