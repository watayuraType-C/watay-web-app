/**
 * 挑戦5(超抽象アニメ美術館)の答えと、その判定。
 * 画面の部品(`"use client"`)から読み込むと、答えがブラウザに送られるので、サーバー側だけで使う。
 *
 * 言いたいアニメが合っていれば正解にしたいので、略し方、漢字の打ち間違い、1文字の誤字も受け付ける。
 */

/** 1問分の答え。 */
type Answer = {
  /** 正式な題名。正解した人の画面に出す。 */
  title: string;
  /** この言葉が含まれていれば正解。そのアニメだと分かる部分だけを並べる。 */
  keywords: readonly string[];
  /** 全体がこれに近ければ正解(1文字の誤字を許す)。 */
  names: readonly string[];
};

/** 問題ごとの答え。 */
const ANSWERS: Readonly<Record<number, Answer>> = {
  1: {
    title: "鬼滅の刃",
    keywords: [
      "鬼滅",
      "きめつ",
      "滅の刃",
      "めつのやいば",
      "無限列車",
      "無限城",
      "kimetsu",
      "demonslayer",
    ],
    names: ["鬼滅の刃", "きめつのやいば"],
  },
  2: {
    title: "葬送のフリーレン",
    keywords: ["ふりーれん", "葬送", "そうそうの", "frieren"],
    names: ["葬送のフリーレン", "そうそうのふりーれん", "ふりーれん"],
  },
  3: {
    title: "薬屋のひとりごと",
    keywords: [
      "薬屋",
      "くすりや",
      "薬やの",
      "くすり屋",
      "ひとりごと",
      "独り言",
    ],
    names: ["薬屋のひとりごと", "くすりやのひとりごと"],
  },
  4: {
    title: "呪術廻戦",
    // 「廻」は変換で出にくいので、「呪術」があれば後ろは問わない
    keywords: ["呪術", "じゅじゅ", "呪じゅつ", "渋谷事変", "jujutsu"],
    names: ["呪術廻戦", "じゅじゅつかいせん"],
  },
  5: {
    title: "【推しの子】",
    keywords: [
      "推しの子",
      "推しのこ",
      "おしの子",
      "おしのこ",
      "押しの子",
      "推し子",
      "推の子",
      "oshinoko",
    ],
    names: ["推しの子", "おしのこ"],
  },
  6: {
    title: "ちいかわ",
    keywords: [
      "ちいかわ",
      "小さくてかわいい",
      "ちいさくてかわいい",
      "chiikawa",
    ],
    names: ["ちいかわ"],
  },
};

/** 小さいかなと、大きいかなの対応。打ち分けを間違えても、正解にするために使う。 */
const SMALL = "ぁぃぅぇぉっゃゅょゎ";
const LARGE = "あいうえおつやゆよわ";

/**
 * 書き方の揺れをそろえる。全角と半角、大文字と小文字、カタカナとひらがな、小さいかなの違いをなくし、
 * 空白と記号を除く。
 */
function normalize(value: string): string {
  return value
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\s\p{P}\p{S}]/gu, "")
    .replace(/[ァ-ヶ]/g, (char) =>
      // カタカナは、ひらがなの 0x60 後ろに、同じ順番で並んでいる
      String.fromCharCode(char.charCodeAt(0) - 0x60),
    )
    .replace(
      new RegExp(`[${SMALL}]`, "g"),
      (char) => LARGE[SMALL.indexOf(char)],
    );
}

/**
 * 違いが「1文字の抜け、余分、打ち間違い、隣どうしの入れ替わり」以内かを返す。
 */
function isOneTypo(a: string, b: string): boolean {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const rest = (x: number, y: number) => a.slice(i + x) === b.slice(i + y);
  return (
    rest(1, 1) || // 打ち間違い
    rest(1, 0) || // 余分な1文字
    rest(0, 1) || // 抜けた1文字
    (a[i] === b[i + 1] && a[i + 1] === b[i] && rest(2, 2)) // 入れ替わり
  );
}

/** そのアニメの言葉が含まれているかを返す。`value` は、そろえた後の回答。 */
function hasKeyword(answer: Answer, value: string): boolean {
  return answer.keywords.some((word) => value.includes(normalize(word)));
}

/** 正式な題名を返す。正解した人の画面にだけ見せる。 */
export function quizTitle(questionNo: number): string {
  return ANSWERS[questionNo]?.title ?? "";
}

/** 回答が正しいかを返す。 */
export function isCorrectQuizAnswer(
  questionNo: number,
  input: string,
): boolean {
  const answer = ANSWERS[questionNo];
  if (!answer) return false;
  const value = normalize(input);
  // 題名をいくつも並べて入れると全問に当たってしまうので、ほかの問題の言葉があれば不正解にする
  const mixed = Object.values(ANSWERS).some(
    (other) => other !== answer && hasKeyword(other, value),
  );
  if (mixed) return false;
  return (
    hasKeyword(answer, value) ||
    answer.names.some((name) => {
      const target = normalize(name);
      // 短い言葉で誤字を許すと、別の言葉まで当たるので、4文字以上だけにする
      return target.length >= 4 && isOneTypo(value, target);
    })
  );
}
