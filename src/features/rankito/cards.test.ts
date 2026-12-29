/**
 * 数字の配り方と、得点の判定(cards.ts)のテスト。
 */
import { describe, expect, it } from "vitest";
import { dealNumbers, judgeOrder, shuffle } from "./cards";

/** 判定から、点だけを取り出す。 */
const points = (numbers: number[]) => judgeOrder(numbers).map((j) => j.point);

describe("judgeOrder", () => {
  it("仕様書の例: 正しい順位のカードだけが、1点になる", () => {
    expect(judgeOrder([12, 70, 45, 93])).toEqual([
      { correctRank: 1, point: 1 },
      { correctRank: 3, point: 0 },
      { correctRank: 2, point: 0 },
      { correctRank: 4, point: 1 },
    ]);
  });

  it("全部正しければ、全員が1点", () => {
    expect(points([1, 2, 50, 100])).toEqual([1, 1, 1, 1]);
  });

  it("隣どうしが正しい順でも、順位がずれていれば0点", () => {
    // 100 が先頭に来たため、1・2・3 の順番は正しくても、順位は全部ずれている
    expect(points([100, 1, 2, 3])).toEqual([0, 0, 0, 0]);
  });

  it("逆順でも、真ん中のカードは、順位が合うので1点", () => {
    expect(points([90, 50, 10])).toEqual([0, 1, 0]);
  });
});

describe("dealNumbers", () => {
  it("1〜100の、重複しない数字を、人数分だけ配る", () => {
    for (let i = 0; i < 200; i++) {
      const numbers = dealNumbers(10);
      expect(new Set(numbers).size).toBe(10);
      expect(Math.min(...numbers)).toBeGreaterThanOrEqual(1);
      expect(Math.max(...numbers)).toBeLessThanOrEqual(100);
    }
  });

  it("100個配ると、1〜100が1回ずつになる(両端も配られる)", () => {
    const sorted = dealNumbers(100).sort((a, b) => a - b);
    expect(sorted).toEqual(Array.from({ length: 100 }, (_, i) => i + 1));
  });
});

describe("shuffle", () => {
  it("中身は変えず、元の配列も書き換えない", () => {
    const original = ["a", "b", "c", "d"];
    const result = shuffle(original);
    expect([...result].sort()).toEqual(original);
    expect(original).toEqual(["a", "b", "c", "d"]);
  });
});
