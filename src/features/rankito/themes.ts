/**
 * RANKITO のカラーモードの一覧。回(1問)ごとに1つ選び、その回のあいだ、全員の画面がそのモードになる。
 * trifecta とは別のゲームだと、ひと目で分かるように、種類も見た目も分けている(docs/rankito/screens.md)。
 * ここには、サーバーでも使う「名前と種類」だけを置く。実際の色や柄は、画面側(`theme-styles.ts`)にある。
 */

/** カラーモードの種類。DBには、この `id` を文字列で保存する(明るめ8種類、暗め2種類)。 */
export const THEMES = [
  { id: "mustard", name: "マスタード" },
  { id: "tomato", name: "トマト" },
  { id: "melon", name: "メロン" },
  { id: "ramune", name: "ラムネ" },
  { id: "bubblegum", name: "バブルガム" },
  { id: "grape", name: "グレープ" },
  { id: "mikan", name: "ミカン" },
  { id: "kraft", name: "クラフト" },
  { id: "casino", name: "カジノ" },
  { id: "arcade", name: "アーケード" },
] as const;

/** カラーモードの `id`。 */
export type ThemeId = (typeof THEMES)[number]["id"];

/** Zod で検査するための、`id` の一覧。 */
export const THEME_IDS = THEMES.map((theme) => theme.id) as [
  ThemeId,
  ...ThemeId[],
];

/** まだ出題がないテーブルや、入口の画面で使うモード。 */
export const DEFAULT_THEME: ThemeId = "mustard";

/** 文字列を、カラーモードの `id` にする。定義にない値(モードを削除した場合など)は、既定に戻す。 */
export function toThemeId(value: string | null | undefined): ThemeId {
  return THEME_IDS.find((id) => id === value) ?? DEFAULT_THEME;
}
