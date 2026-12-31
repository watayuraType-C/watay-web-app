/**
 * 挑戦1(不思議な数式)の答えとヒント、その判定。
 * 画面の部品(`"use client"`)から読み込むと、答えがブラウザに送られるので、サーバー側だけで使う。
 */

/** 挑戦1の番号。 */
export const CHALLENGE1_NO = 1;

/** 正解にする回答。木曜日の、よくある書き方。 */
const ANSWERS = ["もく", "モク", "木", "木曜", "木曜日"];

/** 主催者が、順に出すヒント。 */
export const CHALLENGE1_HINTS: readonly string[] = [
  "「+」は足し算ではないよ",
  "カレンダーを思い出そう",
];

/** 回答が正しいかを返す。全角と半角の違いと、空白は無視する。 */
export function isCorrectAnswer1(answer: string): boolean {
  return ANSWERS.includes(answer.normalize("NFKC").replace(/\s/g, ""));
}
