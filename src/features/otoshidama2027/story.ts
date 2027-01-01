/**
 * お年玉企画2027 の物語。挑戦どうしを「手に入れたアイテムが、次の場所への手がかりになる」形でつなぐ。
 * 答えの手がかりになる言葉は、ブラウザにも送られるので書かない。
 */

/** 1つの挑戦の、物語の中での役割。 */
export type Stage = {
  /** 挑戦の番号(challenges.ts と同じ)。 */
  no: number;
  chapter: string;
  place: string;
  /** 挑戦を始めるときに見せる、あらすじ。 */
  lead: string;
  /** クリアで手に入るもの。 */
  item: { icon: string; name: string };
  /** クリアしたときに見せる、次へつながる話。 */
  clearText: string;
  /** map の丸い絵に使う画像(`public/otoshidama2027/` の名前)。 */
  picture: string;
};

/** 物語の一覧。挑戦の番号の順に並べる。 */
export const STAGES: readonly Stage[] = [
  {
    no: 1,
    chapter: "第一章",
    place: "じっちゃんの家",
    lead: "からっぽの金庫の前に、クマが残した暗号があった。解けば、アジトの場所が分かるはず!",
    item: { icon: "🗺️", name: "アジトの地図" },
    clearText: "暗号を解くと、アジトの地図が浮かび上がった!",
    picture: "char-bear",
  },
  {
    no: 2,
    chapter: "第二章",
    place: "クマのアジト",
    lead: "地図の先で、クマがお年玉を抱えて眠っていた。起こさないように、そっと取り返せ!",
    item: { icon: "📱", name: "クマのスマホ" },
    clearText: "あと一歩で逃げられた…。でも、クマがスマホを落としていった!",
    picture: "bear-sleep",
  },
  {
    no: 3,
    chapter: "第三章",
    place: "落としたスマホ",
    lead: "スマホを開く合言葉は、流行語の中に隠されている。伏せ字のランキングを読み解け!",
    item: { icon: "🔑", name: "ガレージの鍵" },
    clearText: "スマホが開いた! 中にあったのは、秘密のガレージの鍵だ!",
    picture: "bear-escape",
  },
  {
    no: 4,
    chapter: "第四章",
    place: "秘密のガレージ",
    lead: "追跡用のバイクを、時限ロックが守っている。3人そろって、ぴったりの秒数で止めろ!",
    item: { icon: "🏍️", name: "追跡サイドカー" },
    clearText: "ロック解除! 3人乗りの追跡サイドカーが動き出した!",
    picture: "chase-hero",
  },
  {
    no: 5,
    chapter: "第五章",
    place: "夢の中の美術館",
    lead: "サイドカーで走り出すと、いつのまにか不思議な夢の中へ…。6枚の絵が表すアニメを見破れば、クマの逃げ道が見えてくる!",
    item: { icon: "🧭", name: "クマの逃走ルート" },
    clearText: "6枚の絵がつながって、クマの逃走ルートが浮かび上がった!",
    picture: "quiz-5",
  },
  {
    no: 6,
    chapter: "最終章",
    place: "夜明け前の道路",
    lead: "逃げるクマのバイクが見えた! 障害物を跳び越えて、夜が明ける前に追いつけ!",
    item: { icon: "🧧", name: "お年玉" },
    clearText: "ついに、お年玉を取り返した!",
    picture: "chase-bear",
  },
];

/** map で、案内役のひつじが話す言葉。クリアした数で変わる。 */
export function guideMessage(clearedCount: number): string {
  return (
    [
      "大変です! お年玉が盗まれました。まずは、金庫の前に残された暗号を調べましょう。",
      "地図が手に入りましたね。クマのアジトへ、しのび込みましょう。静かに、ですよ…。",
      "クマが落としたスマホです。開けば、次の行き先が分かるかもしれません。",
      "ガレージの鍵です! 中のバイクがあれば、クマに追いつけますよ。",
      "サイドカーが動きましたね! …おや、急に眠気が。夢の中の美術館に、クマの逃げ道が隠されているようです。",
      "逃走ルートが分かりました。夜明けまで、あと少し。最後の追跡です!",
    ][clearedCount] ??
    "お年玉を取り返しましたね! もうすぐ初日の出です。じっちゃんのところへ帰りましょう。"
  );
}

/**
 * 一番新しくクリアした挑戦のお祝いを、まだ見せていなければ、その番号を返す。見せていれば null。
 * 先の挑戦まで進んだ後で、前の挑戦のお祝いが遅れて出ないように、一番新しいものだけを調べる。
 */
export function newestUncelebrated(
  cleared: readonly number[],
  celebrated: readonly number[],
): number | null {
  if (cleared.length === 0) return null;
  const newest = Math.max(...cleared);
  return celebrated.includes(newest) ? null : newest;
}
