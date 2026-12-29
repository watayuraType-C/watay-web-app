/**
 * カラーモード(画面の配色と背景の組み合わせ)の一覧。
 * trifecta と RANKITO で共通。回(1問)ごとに1つ選び、その回のあいだ、全員の画面がそのモードになる(docs/trifecta/screens.md)。
 * ここには、サーバーでも使う「名前と種類」だけを置く。実際の色や背景の図形は、画面側(`src/components/game/theme-styles.ts`)にある。
 */

/** カラーモードの種類。DBには、この `id` を文字列で保存する(明るめ8種類、暗め2種類)。 */
export const THEMES = [
  { id: "sky", name: "スカイ" },
  { id: "sakura", name: "サクラ" },
  { id: "mint", name: "ミント" },
  { id: "lemon", name: "レモン" },
  { id: "peach", name: "ピーチ" },
  { id: "lavender", name: "ラベンダー" },
  { id: "aqua", name: "アクア" },
  { id: "sand", name: "サンド" },
  { id: "midnight", name: "ミッドナイト" },
  { id: "ember", name: "エンバー" },
] as const;

/** カラーモードの `id`。 */
export type ThemeId = (typeof THEMES)[number]["id"];

/** Zod で検査するための、`id` の一覧。 */
export const THEME_IDS = THEMES.map((theme) => theme.id) as [
  ThemeId,
  ...ThemeId[],
];

/** まだ出題がないテーブルや、入口の画面で使うモード。 */
export const DEFAULT_THEME: ThemeId = "sky";

/**
 * 文字列を、カラーモードの `id` として使えるかを調べる。定義にない値(モードを削除した場合など)は、既定に戻す。
 */
export function toThemeId(value: string | null | undefined): ThemeId {
  return THEME_IDS.find((id) => id === value) ?? DEFAULT_THEME;
}
