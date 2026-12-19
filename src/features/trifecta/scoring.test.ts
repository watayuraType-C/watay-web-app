/**
 * 得点の計算(scoring.ts)のテスト。
 * 迷いやすいケース、210通りの総当たり、不正な入力を確かめる(docs/trifecta/scoring.md)。
 */
import { describe, expect, it } from "vitest";
import { OPTION_COUNT, scorePicks, topPicks, type HitType } from "./scoring";

/** オーナーの選択。A=0, B=1, C=2 とし、残りの D〜G は 3〜6。 */
const OWNER = [0, 1, 2] as const;

describe("scorePicks: 迷いやすいケース(オーナー A,B,C)", () => {
  // [予想, 期待する種類, 期待する点]
  const cases: [string, number[], HitType, number][] = [
    ["3つとも同じ順", [0, 1, 2], "SANRENTAN", 6],
    ["3つ一致で、順位違い(2位だけ合っていても4点)", [2, 1, 0], "SANRENPUKU", 4],
    ["1位と2位が一致", [0, 1, 3], "NIRENTAN", 3],
    ["1位は合うが2位が違う(タンよりプクプクが高い)", [0, 2, 3], "PUKUPUKU", 2],
    ["2つ一致だが、順位が違う", [1, 0, 3], "PUKUPUKU", 2],
    ["一致が1つで、それが1位", [0, 3, 4], "TAN", 1],
    ["一致が1つで、1位ではない", [3, 0, 4], "NONE", 0],
    ["一致なし", [3, 4, 5], "NONE", 0],
  ];

  it.each(cases)("%s", (_name, guess, type, points) => {
    expect(scorePicks(OWNER, guess)).toEqual({ type, points });
  });
});

/** 0〜6から3つを順番に選ぶ、すべての並び(7×6×5 = 210通り)。 */
function allGuesses(): [number, number, number][] {
  const result: [number, number, number][] = [];
  for (let a = 0; a < OPTION_COUNT; a++)
    for (let b = 0; b < OPTION_COUNT; b++)
      for (let c = 0; c < OPTION_COUNT; c++)
        if (a !== b && a !== c && b !== c) result.push([a, b, c]);
  return result;
}

/** 種類ごとの通り数を数える。 */
function countByType(owner: readonly number[]): Record<HitType, number> {
  const counts: Record<HitType, number> = {
    SANRENTAN: 0,
    SANRENPUKU: 0,
    NIRENTAN: 0,
    PUKUPUKU: 0,
    TAN: 0,
    NONE: 0,
  };
  for (const guess of allGuesses()) counts[scorePicks(owner, guess).type]++;
  return counts;
}

describe("scorePicks: 総当たり", () => {
  const expected = {
    SANRENTAN: 1,
    SANRENPUKU: 5,
    NIRENTAN: 4,
    PUKUPUKU: 68,
    TAN: 12,
    NONE: 120,
  };

  it("全体は210通り", () => {
    expect(allGuesses()).toHaveLength(210);
  });

  it("種類ごとの通り数が、仕様書の表と一致する", () => {
    expect(countByType(OWNER)).toEqual(expected);
  });

  it("オーナーの選び方を変えても、通り数は変わらない(番号の値に依存しない)", () => {
    expect(countByType([6, 5, 4])).toEqual(expected);
    expect(countByType([3, 0, 6])).toEqual(expected);
  });
});

describe("scorePicks: 不正な入力", () => {
  it.each([
    ["個数が足りない", [0, 1]],
    ["個数が多い", [0, 1, 2, 3]],
    ["重複がある", [1, 1, 2]],
    ["範囲外(7)", [0, 1, 7]],
    ["範囲外(負の数)", [-1, 1, 2]],
    ["整数でない", [0, 1, 1.5]],
  ])("予想が不正(%s)なら例外", (_name, guess) => {
    expect(() => scorePicks(OWNER, guess)).toThrow();
  });

  it("オーナーの選択が不正でも例外", () => {
    expect(() => scorePicks([0, 0, 1], [0, 1, 2])).toThrow();
  });
});

describe("topPicks: 7つの並びから、上位3つを取り出す", () => {
  it("先頭の3つを、そのままの順番で返す", () => {
    expect(topPicks([6, 2, 4, 0, 1, 3, 5])).toEqual([6, 2, 4]);
  });

  it("4〜7位の並びが違っても、採点は同じ(上位3つだけを使う)", () => {
    const owner = topPicks([0, 1, 2, 3, 4, 5, 6]);
    const a = scorePicks(owner, topPicks([0, 1, 3, 2, 4, 5, 6]));
    const b = scorePicks(owner, topPicks([0, 1, 3, 6, 5, 4, 2]));
    expect(a).toEqual(b);
    expect(a).toEqual({ type: "NIRENTAN", points: 3 });
  });

  it.each([
    ["3つだけ", [0, 1, 2]],
    ["重複", [0, 0, 1, 2, 3, 4, 5]],
    ["範囲外", [0, 1, 2, 3, 4, 5, 7]],
    ["8つ", [0, 1, 2, 3, 4, 5, 6, 0]],
  ])("不正な並び(%s)は例外", (_name, order) => {
    expect(() => topPicks(order)).toThrow();
  });
});
