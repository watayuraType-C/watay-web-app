/**
 * 数字を配る処理と、得点の判定。DBに触れない関数だけを置く(docs/rankito/overview.md の「得点」)。
 */
import { randomInt } from "node:crypto";

/** 配る数字の範囲。 */
export const MIN_NUMBER = 1;
export const MAX_NUMBER = 100;

/** 0以上 `max` 未満の整数を、ランダムに返す関数。テストで、結果を固定するために差し替える。 */
type RandomInt = (max: number) => number;

/** 既定の乱数。推測しにくい、暗号用の乱数を使う。 */
const secureRandom: RandomInt = (max) => randomInt(max);

/** 並びを、ランダムに混ぜた新しい配列を返す。 */
export function shuffle<T>(
  items: readonly T[],
  random: RandomInt = secureRandom,
): T[] {
  const result = [...items];
  // 後ろから順に、「まだ決まっていない中の1つ」と入れ替える。すべての並びが、同じ確率になる
  for (let i = result.length - 1; i > 0; i--) {
    const j = random(i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/** 1〜100から、重複のない数字を `count` 個、ランダムに選ぶ。 */
export function dealNumbers(
  count: number,
  random: RandomInt = secureRandom,
): number[] {
  const all = Array.from(
    { length: MAX_NUMBER - MIN_NUMBER + 1 },
    (_, i) => MIN_NUMBER + i,
  );
  return shuffle(all, random).slice(0, count);
}

/** 1枚の判定。 */
export type Judgement = {
  /** 正しい順位(小さい順。1から)。 */
  correctRank: number;
  /** 順位が合っていれば1、違えば0。 */
  point: 0 | 1;
};

/**
 * 並べた順の数字を受け取り、1枚ずつ、正しい順位と点を返す。
 * 数字は重複しない前提(配るときと、DBの一意制約で守っている)なので、正しい順位は、1通りに決まる。
 */
export function judgeOrder(numbers: readonly number[]): Judgement[] {
  const sorted = [...numbers].sort((a, b) => a - b);
  return numbers.map((number, index) => {
    const correctRank = sorted.indexOf(number) + 1;
    return { correctRank, point: correctRank === index + 1 ? 1 : 0 };
  });
}
