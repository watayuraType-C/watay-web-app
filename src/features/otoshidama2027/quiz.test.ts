/** 挑戦5のルールと答え(quiz.ts、quiz-answers.ts)のテスト。 */
import { describe, expect, it } from "vitest";
import { isQuizCleared, QUIZ_NUMBERS, quizCounts } from "./quiz";
import { isCorrectQuizAnswer, quizTitle } from "./quiz-answers";

describe("isCorrectQuizAnswer", () => {
  it("すべての問題に、正式な題名で正解できる", () => {
    for (const no of QUIZ_NUMBERS) {
      expect(quizTitle(no)).not.toBe("");
      expect(isCorrectQuizAnswer(no, quizTitle(no))).toBe(true);
    }
  });

  it("かなの種類、空白、記号の違いは、正解にする", () => {
    expect(isCorrectQuizAnswer(1, " キメツの ヤイバ ")).toBe(true);
    expect(isCorrectQuizAnswer(2, "ふりーれん")).toBe(true);
    expect(isCorrectQuizAnswer(5, "推しの子")).toBe(true);
    expect(isCorrectQuizAnswer(6, "チイカワ")).toBe(true);
  });

  it.each([
    [
      1,
      [
        "きめつ",
        "鬼滅",
        "気滅の刃",
        "鬼減の刃",
        "鬼滅の葉",
        "キメツノヤイバ",
        "無限列車",
        "Demon Slayer",
      ],
    ],
    [
      2,
      [
        "フリーレン",
        "ふりーれん",
        "葬送の",
        "早々のフリーレン",
        "そうそうのふりれん",
        "フーリレン",
      ],
    ],
    [
      3,
      [
        "薬屋",
        "くすりや",
        "薬屋の独り言",
        "薬やのひとりごと",
        "薬谷のひとりごと",
        "クスリヤノヒトリゴト",
      ],
    ],
    [
      4,
      [
        "呪術",
        "じゅじゅつ",
        "呪術回戦",
        "呪術改戦",
        "呪述廻戦",
        "じゆじゆつかいせん",
        "じゅじゅちゅ回戦",
        "渋谷事変",
      ],
    ],
    [5, ["推しの子", "おしの子", "オシノコ", "押しの子", "推し子", "おしのご"]],
    [
      6,
      [
        "ちいかわ",
        "チイカワ",
        "ちーかわ",
        "ちいかは",
        "ちいかわの映画",
        "なんか小さくてかわいいやつ",
      ],
    ],
  ])("問題%iは、略し方や誤字でも正解にする", (no, answers) => {
    expect(answers.filter((a) => !isCorrectQuizAnswer(no, a))).toEqual([]);
  });

  it("別のアニメは、どの問題でも不正解", () => {
    const others = [
      "ワンピース",
      "ドラゴンボール",
      "名探偵コナン",
      "進撃の巨人",
      "スパイファミリー",
      "チェンソーマン",
      "ハイキュー",
      "僕のヒーローアカデミア",
      "ポケモン",
      "ドラえもん",
      "銀魂",
      "ブルーロック",
      "ダンダダン",
      "怪獣8号",
      "アニメ",
      "わからない",
      "鬼",
      "刃",
      "子",
      "",
    ];
    const accepted = QUIZ_NUMBERS.flatMap((no) =>
      others.filter((a) => isCorrectQuizAnswer(no, a)).map((a) => `${no}:${a}`),
    );
    expect(accepted).toEqual([]);
  });

  it("別の問題の答え、題名を並べた回答、存在しない問題は、不正解", () => {
    for (const no of QUIZ_NUMBERS) {
      for (const other of QUIZ_NUMBERS.filter((n) => n !== no)) {
        expect(isCorrectQuizAnswer(no, quizTitle(other))).toBe(false);
      }
    }
    expect(isCorrectQuizAnswer(1, "鬼滅呪術ちいかわ")).toBe(false);
    expect(isCorrectQuizAnswer(7, "鬼滅の刃")).toBe(false);
  });
});

describe("isQuizCleared", () => {
  const all = QUIZ_NUMBERS.map((questionNo) => ({ seat: "user1", questionNo }));

  it("1人が全問正解すると、クリア", () => {
    expect(isQuizCleared(all)).toBe(true);
  });

  it("3人の正解は、足し合わせない", () => {
    const shared = all.map((item, i) => ({
      ...item,
      seat: `user${(i % 3) + 1}`,
    }));
    expect(isQuizCleared(shared)).toBe(false);
    expect(quizCounts(shared).map(({ count }) => count)).toEqual([2, 2, 2]);
  });
});
