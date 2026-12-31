/**
 * 挑戦3(2026年の流行語)の答え・暗証番号・ヒントと、その判定。
 * 画面の部品(`"use client"`)から読み込むと、答えがブラウザに送られるので、サーバー側だけで使う。
 */

/** 挑戦3の番号。 */
export const CHALLENGE3_NO = 3;

/** 正解にする回答。ひらがなの「が」で入力しても正解にする。 */
const ANSWERS = ["笑ガミ", "笑がみ"];

/** 1つのヒント。 */
export type Hint = {
  /** どの順位の流行語のヒントか。 */
  rank: number;
  /** ヒントの文。 */
  text: string;
};

/** 役割ごとのヒントと、それを開く暗証番号。暗証番号は、部屋に隠す紙に書く。 */
const HINTS: Readonly<Record<string, Hint & { pin: string }>> = {
  user1: {
    rank: 1,
    pin: "1234",
    text: "脳内物質ほしさに、刺激を追い続ける子ども",
  },
  user2: { rank: 2, pin: "7777", text: "friend と enemy を合わせた言葉" },
  user3: { rank: 3, pin: "3333", text: "冷めた態度で、鼻で笑うこと" },
};

/** スマホの入力の揺れ(全角と半角の違い、前後や途中の空白)をそろえる。 */
function normalize(value: string): string {
  return value.normalize("NFKC").replace(/\s/g, "");
}

/** 回答が正しいかを返す。 */
export function isCorrectAnswer(answer: string): boolean {
  return ANSWERS.includes(normalize(answer));
}

/**
 * 役割と暗証番号が合っていれば、ヒントを返す。合わなければ null。
 * ほかの順位の番号を見つけても使えないように、自分の役割の番号だけを受け付ける。
 */
export function findHint(role: string, pin: string): Hint | null {
  const hint = HINTS[role];
  if (!hint || normalize(pin) !== hint.pin) return null;
  return { rank: hint.rank, text: hint.text };
}

/** すべてのヒントを、順位の順に返す。主催者にだけ見せる。 */
export function allHints(): Hint[] {
  return Object.values(HINTS).map(({ rank, text }) => ({ rank, text }));
}
