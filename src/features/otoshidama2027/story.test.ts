/** 物語のデータ(story.ts)のテスト。 */
import { describe, expect, it } from "vitest";
import { CHALLENGES } from "./challenges";
import { guideMessage, newestUncelebrated, STAGES } from "./story";

describe("物語", () => {
  it("すべての挑戦に、物語がある", () => {
    expect(STAGES.map((stage) => stage.no)).toEqual(
      CHALLENGES.map((challenge) => challenge.no),
    );
  });

  it("案内の言葉は、進み具合ごとに違う", () => {
    const messages = [0, 1, 2, 3, 4, 5].map(guideMessage);
    expect(new Set(messages).size).toBe(6);
  });

  it("お祝いは、まだ見せていない一番新しいものだけ", () => {
    expect(newestUncelebrated([1, 2], [1])).toBe(2);
    expect(newestUncelebrated([1, 2, 3], [])).toBe(3);
    expect(newestUncelebrated([1], [1])).toBeNull();
    expect(newestUncelebrated([], [])).toBeNull();
  });
});
