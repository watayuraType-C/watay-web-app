/**
 * ラーメンコンシェルジュで使う画像のパス。
 * フォルダ名の先頭の `_` は、URL(画面)にしないための、Next.js の決まり。
 */

/** 画像の置き場所(`public/` の下)。 */
const DIR = "/ramen-concierge";

/** キャラクター「らーなびちゃん」の名前。 */
export const CHARACTER_NAME = "らーなびちゃん";

/** 入口画面の背景(題字とキャラクター入り)。 */
export const TITLE_IMAGE = `${DIR}/title.webp`;

/** 会話画面の左上に出す題字。 */
export const LOGO_IMAGE = `${DIR}/logo.webp`;

/** 吹き出しに付ける顔のアイコン。 */
export const ICON_IMAGE = `${DIR}/icon.webp`;

/** 会話の状況ごとの背景。表情を変えて、いま何をしているかを伝える。 */
export const BACKGROUND_IMAGES = {
  /** 入力を待っている。 */
  waiting: `${DIR}/bg-waiting.webp`,
  /** 処理中。 */
  thinking: `${DIR}/bg-thinking.webp`,
  /** 提案や確認カードを表示している。 */
  suggesting: `${DIR}/bg-suggesting.webp`,
  /** 登録や修正が完了した。 */
  happy: `${DIR}/bg-happy.webp`,
  /** キャラクターなし(記録の一覧)。 */
  plain: `${DIR}/background.webp`,
} as const;

/** 背景の種類。 */
export type Mood = keyof typeof BACKGROUND_IMAGES;
