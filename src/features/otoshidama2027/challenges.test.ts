/**
 * 挑戦の進み具合のルール(challenges.ts)のテスト。
 */
import { describe, expect, it } from "vitest";
import { challengeStatus, findChallenge, isAllCleared } from "./challenges";

describe("challengeStatus", () => {
  it("最初は、1つ目だけ挑戦できる", () => {
    const cleared = new Set<number>();
    expect(challengeStatus(1, cleared)).toBe("open");
    expect(challengeStatus(2, cleared)).toBe("locked");
  });

  it("クリアすると、次が開く。クリア済みは、cleared のまま", () => {
    const cleared = new Set([1]);
    expect(challengeStatus(1, cleared)).toBe("cleared");
    expect(challengeStatus(2, cleared)).toBe("open");
    expect(challengeStatus(3, cleared)).toBe("locked");
  });
});

describe("findChallenge / isAllCleared", () => {
  it("存在しない番号は、見つからない", () => {
    expect(findChallenge(0)).toBeUndefined();
    expect(findChallenge(6)).toBeUndefined();
    expect(findChallenge(Number.NaN)).toBeUndefined();
  });

  it("5つすべてクリアしたときだけ、完了になる", () => {
    expect(isAllCleared(new Set([1, 2, 3, 4]))).toBe(false);
    expect(isAllCleared(new Set([1, 2, 3, 4, 5]))).toBe(true);
  });
});
