/**
 * カラーモードの配色の形と、CSS 変数への変換。ゲームごとに色と背景は違うが、
 * 共通の部品(ボタン、入力欄など)が同じ変数を使えるように、形だけをそろえている。
 */
import type { CSSProperties } from "react";

/** 1つのモードの配色。すべて `#rrggbb` で書く(コントラスト比を、テストで計算するため)。 */
export type ThemeColors = {
  /** ページ全体の背景。 */
  bg: string;
  /** 本文の文字。 */
  text: string;
  /** 補助の文字(説明文など)。 */
  muted: string;
  /** カード(面)の背景。 */
  surface: string;
  /** カードの中の、行などの背景。 */
  surface2: string;
  /** 線。 */
  line: string;
  /** 強調色。ボタンや順位のバッジの背景に使う。 */
  accent: string;
  /** 強調色の上に載せる文字。 */
  onAccent: string;
  /** 強調色の文字版。見出しなど、背景の上に直接置く強調の文字に使う。 */
  ink: string;
  /** 背景の図形や柄に使う色。 */
  c1: string;
  c2: string;
  c3: string;
  /** 紙吹雪の色(はっきりした色)。 */
  confetti: readonly [string, string, string, string];
};

/**
 * 配色を、CSS 変数にして返す。画面全体の外枠の `style` に渡すと、その中の全部の部品が、この色を使える。
 */
export function colorVars(colors: ThemeColors, dark: boolean): CSSProperties {
  return {
    "--tf-bg": colors.bg,
    "--tf-text": colors.text,
    "--tf-muted": colors.muted,
    "--tf-surface": colors.surface,
    "--tf-surface2": colors.surface2,
    "--tf-line": colors.line,
    "--tf-accent": colors.accent,
    "--tf-on-accent": colors.onAccent,
    "--tf-ink": colors.ink,
    "--tf-c1": colors.c1,
    "--tf-c2": colors.c2,
    "--tf-c3": colors.c3,
    "--tf-k1": colors.confetti[0],
    "--tf-k2": colors.confetti[1],
    "--tf-k3": colors.confetti[2],
    "--tf-k4": colors.confetti[3],
    // 選択欄などの、ブラウザ標準の部品の色合いを、背景に合わせる
    colorScheme: dark ? "dark" : "light",
  } as CSSProperties;
}
