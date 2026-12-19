/**
 * ラーメンコンシェルジュで使う画像のパス。
 * フォルダ名の先頭の `_` は、URL(画面)にしないための、Next.js の決まり。
 */

/** 画像の置き場所(`public/` の下)。 */
const DIR = "/ramen-concierge";

/** キャラクター「らーなびちゃん」の名前。 */
export const CHARACTER_NAME = "らーなびちゃん";

/**
 * 全画面の背景。路地の絵を、あらかじめぼかして軽くしたもの。
 * ぼかしは画像に焼き込んである(CSS で毎回ぼかすと、スマホで重くなるため)。
 */
export const BACKGROUND_IMAGE = `${DIR}/bg-blur.webp`;

/** 会話画面の左上(スマホでは上)に出す題字。 */
export const LOGO_IMAGE = `${DIR}/logo.webp`;

/** 吹き出しに付ける顔のアイコン。 */
export const ICON_IMAGE = `${DIR}/icon.webp`;

/**
 * 状況ごとのキャラクター(背景が透明な切り抜き)。
 * 表情とポーズを変えて、いま何をしているかを伝える。
 */
export const CHARACTER_IMAGES = {
  /** 入力を待っている。 */
  waiting: `${DIR}/waiting.webp`,
  /** 処理中。 */
  thinking: `${DIR}/thinking.webp`,
  /** 提案や確認カードを表示している。 */
  suggesting: `${DIR}/suggesting.webp`,
  /** 登録や修正が完了した。入口のあいさつにも使う。 */
  happy: `${DIR}/happy.webp`,
} as const;

/** キャラクターの状況(表情)の種類。 */
export type Mood = keyof typeof CHARACTER_IMAGES;
