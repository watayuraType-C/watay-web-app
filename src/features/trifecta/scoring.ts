/**
 * trifecta の得点を計算するルール。
 * DBや時刻に触れない純粋関数だけを置き、DBなしでテストできるようにしている(docs/trifecta/scoring.md)。
 */

/** 選択肢の番号(0〜6)を、1位・2位・3位の順に並べたもの。 */
export type Picks = readonly [number, number, number];

/** 的中の種類。`NONE` は、どれにも当てはまらない「はずれ」。 */
export type HitType =
  "SANRENTAN" | "SANRENPUKU" | "NIRENTAN" | "PUKUPUKU" | "TAN" | "NONE";

/** 採点の結果。種類と、その点数。 */
export type ScoreResult = { type: HitType; points: number };

/** 選択肢の数。 */
export const OPTION_COUNT = 7;

/**
 * 種類ごとの点数。
 * 「当てはまるものの中で最高の1つだけ」を加点するので、足し算はしない。
 */
export const POINTS: Record<HitType, number> = {
  SANRENTAN: 6,
  SANRENPUKU: 4,
  NIRENTAN: 3,
  PUKUPUKU: 2,
  TAN: 1,
  NONE: 0,
};

/**
 * 回答が「0〜6の整数を、重複なく3つ」であることを確かめる。不正なら例外を投げる。
 * 入力は呼ぶ前に Zod で検証する前提だが、採点を間違えないための二重の安全装置として置く。
 */
function assertValidPicks(picks: readonly number[], label: string): void {
  const valid =
    picks.length === 3 &&
    picks.every((n) => Number.isInteger(n) && n >= 0 && n < OPTION_COUNT) &&
    new Set(picks).size === 3;
  if (!valid) {
    throw new Error(
      `${label}が不正です(0〜6の整数を、重複なく3つ): ${JSON.stringify(picks)}`,
    );
  }
}

/** 採点に使う順位の数(上位3つ)。 */
export const TOP_COUNT = 3;

/**
 * 7つ全部を並べた順位(1位〜7位)から、採点に使う上位3つを取り出す。4〜7位は、点数に影響しない。
 * 並びが不正(7つでない、重複、0〜6の範囲外)のときは、例外を投げる(採点を間違えないための二重の安全装置)。
 */
export function topPicks(order: readonly number[]): [number, number, number] {
  const valid =
    order.length === OPTION_COUNT &&
    order.every((n) => Number.isInteger(n) && n >= 0 && n < OPTION_COUNT) &&
    new Set(order).size === OPTION_COUNT;
  if (!valid) {
    throw new Error(
      `順位が不正です(0〜6を1回ずつ、7つ): ${JSON.stringify(order)}`,
    );
  }
  return [order[0], order[1], order[2]];
}

/**
 * オーナーの3つと、参加者の予想の3つを比べて、的中の種類と点数を返す。
 * 当てはまる種類のうち、最も高いものだけを採用する。
 */
export function scorePicks(
  ownerPicks: readonly number[],
  guessPicks: readonly number[],
): ScoreResult {
  assertValidPicks(ownerPicks, "オーナーの選択");
  assertValidPicks(guessPicks, "予想");

  const [o1, o2, o3] = ownerPicks;
  const [g1, g2, g3] = guessPicks;

  // 順位を見ずに、同じ選択肢が何個あるか(予想の3つは重複なしなので、そのまま数えられる)
  const common = guessPicks.filter((n) => ownerPicks.includes(n)).length;

  // 上から順に調べ、最初に当てはまったものが、最も高い点になる
  let type: HitType;
  if (g1 === o1 && g2 === o2 && g3 === o3) type = "SANRENTAN";
  else if (common === 3) type = "SANRENPUKU";
  else if (g1 === o1 && g2 === o2) type = "NIRENTAN";
  else if (common >= 2) type = "PUKUPUKU";
  else if (g1 === o1) type = "TAN";
  else type = "NONE";

  return { type, points: POINTS[type] };
}
