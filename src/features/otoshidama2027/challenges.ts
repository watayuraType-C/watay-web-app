/**
 * お年玉企画2027 の挑戦の一覧と、進み具合のルール。DBに触れない処理だけを置いて、DBなしでテストできるようにする。
 */

/** 1つの挑戦。 */
export type Challenge = {
  /** 挑戦の番号。この順に開く。DBの記録にも、この番号を使う。 */
  no: number;
  /** 画面に表示する名前。 */
  title: string;
};

/** 挑戦の一覧。番号の順に並べる。 */
export const CHALLENGES: readonly Challenge[] = [
  { no: 1, title: "不思議な数式" },
  { no: 2, title: "クマから取り返せ" },
  { no: 3, title: "2026年の流行語" },
  { no: 4, title: "ジャストタイムストップ" },
  { no: 5, title: "超抽象アニメ美術館" },
  { no: 6, title: "悪いクマを追え" },
];

/** map に表示する、挑戦の状態。`locked` は、前の挑戦がまだなので入れない。 */
export type ChallengeStatus = "cleared" | "open" | "locked";

/** 番号から、挑戦を探す。URL や画面から来た値なので、存在しなければ undefined。 */
export function findChallenge(no: number): Challenge | undefined {
  return CHALLENGES.find((challenge) => challenge.no === no);
}

/**
 * 挑戦の状態を決める。クリア済みは、前の挑戦の状態に関係なく、入り直せる。
 * 未クリアは、1つ目か、1つ前がクリア済みなら挑戦できる。
 */
export function challengeStatus(
  no: number,
  cleared: ReadonlySet<number>,
): ChallengeStatus {
  if (cleared.has(no)) return "cleared";
  return no === 1 || cleared.has(no - 1) ? "open" : "locked";
}

/** 全部の挑戦をクリアしたか。エンディングを開けるかの判定に使う。 */
export function isAllCleared(cleared: ReadonlySet<number>): boolean {
  return CHALLENGES.every((challenge) => cleared.has(challenge.no));
}
