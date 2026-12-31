/** 挑戦5のルールを確かめるテスト。 */
import { describe, expect, it } from "vitest";
import { type ChaseState, distanceOf, isNetInSync } from "./chase";

/** 3人の成功の数を指定して、状態を作る。 */
const state = (...scores: number[]): ChaseState => ({
  serverNow: 0,
  run: null,
  seats: scores.map((score, i) => ({
    seat: `user${i + 1}`,
    score,
    netAt: null,
  })),
});

describe("distanceOf", () => {
  it("最初は100mで、全員が役目を果たすと0mになる", () => {
    expect(distanceOf(state())).toBe(100);
    expect(distanceOf(state(200, 15, 15))).toBe(0);
  });

  it("1人がいくら頑張っても、3分の1より多くは縮まらない", () => {
    expect(distanceOf(state(9999, 0, 0))).toBe(67);
  });
});

describe("isNetInSync", () => {
  it("3人の時刻が近いときだけ、そろったことにする", () => {
    expect(isNetInSync([1000, 1500, 2200])).toBe(true);
    expect(isNetInSync([1000, 1500, 2300])).toBe(false);
    expect(isNetInSync([1000, 1500, null])).toBe(false);
  });
});
