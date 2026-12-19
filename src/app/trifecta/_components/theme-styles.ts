/**
 * カラーモードごとの、配色と背景の図形の定義。画面は、ここの値を CSS 変数として受け取って使う。
 * こうしておくと、モードを足しても、各画面の作りは変えずに済む。
 * モードの種類と名前は、サーバーでも使うので、`src/features/trifecta/themes.ts` にある。
 */
import type { CSSProperties } from "react";
import type { ThemeId } from "@/features/trifecta/themes";

/** 1つのモードの配色。すべて `#rrggbb` で書く(コントラスト比を、テストで計算するため)。 */
export type ThemeColors = {
  /** ページ全体の背景。 */
  bg: string;
  /** 本文の文字。 */
  text: string;
  /** 補助の文字(説明文など)。 */
  muted: string;
  /** カード(面)の背景。実際は、少し透かして使う。 */
  surface: string;
  /** カードの中の、行などの背景。 */
  surface2: string;
  /** 細い線。 */
  line: string;
  /** 強調色。ボタンや順位のバッジの背景に使う。 */
  accent: string;
  /** 強調色の上に載せる文字。 */
  onAccent: string;
  /** 強調色の文字版。見出しなど、背景の上に直接置く強調の文字に使う。 */
  ink: string;
  /** 背景の図形に使う色(やわらかい色)。 */
  c1: string;
  c2: string;
  c3: string;
  /** 紙吹雪の色(はっきりした色)。 */
  confetti: readonly [string, string, string, string];
};

/** 背景の図形の種類。 */
export type ShapeKind =
  "circle" | "ring" | "diamond" | "triangle" | "hex" | "square" | "bar";

/** 図形の塗りに使える色の名前。 */
export type ColorKey = "c1" | "c2" | "c3" | "accent";

/** 背景の図形1つ。位置は画面に対する割合(%)、大きさは画面の短い辺に対する割合(vmin)。 */
export type Shape = {
  kind: ShapeKind;
  /** 中心の位置。左端が0、右端が100。 */
  x: number;
  /** 中心の位置。上端が0、下端が100。 */
  y: number;
  /** 大きさ(vmin)。 */
  size: number;
  /** 回転(度)。 */
  rotate: number;
  /** 塗り(2色のグラデーション)。 */
  fill: readonly [ColorKey, ColorKey];
  /** ぼかしの強さ(px)。 */
  blur: number;
  /** 不透明度(0〜1)。 */
  opacity: number;
};

/** 1つのモードの見た目。 */
export type ThemeStyle = {
  /** 暗い背景か。フォームの部品(選択欄など)の色合いを、合わせるために使う。 */
  dark: boolean;
  colors: ThemeColors;
  shapes: readonly Shape[];
};

/** 図形を、短く書くための関数。 */
function shape(
  kind: ShapeKind,
  x: number,
  y: number,
  size: number,
  rotate: number,
  a: ColorKey,
  b: ColorKey,
  blur: number,
  opacity: number,
): Shape {
  return { kind, x, y, size, rotate, fill: [a, b], blur, opacity };
}

/**
 * 全モードの定義。明るめ8種類と、暗め2種類。
 * 色と図形の配置は、モードごとに変えている(色が違うだけにしない)。
 */
export const THEME_STYLES: Record<ThemeId, ThemeStyle> = {
  sky: {
    dark: false,
    colors: {
      bg: "#eff8ff",
      text: "#0f2a43",
      muted: "#4a6a89",
      surface: "#ffffff",
      surface2: "#dbeeff",
      line: "#a9d2f5",
      accent: "#0369a1",
      onAccent: "#ffffff",
      ink: "#075985",
      c1: "#60a5fa",
      c2: "#7dd3fc",
      c3: "#a5b4fc",
      confetti: ["#0284c7", "#38bdf8", "#6366f1", "#f59e0b"],
    },
    shapes: [
      shape("circle", 85, 12, 78, 0, "c1", "c2", 50, 0.55),
      shape("ring", 8, 78, 70, 0, "c3", "c1", 22, 0.5),
      shape("diamond", 18, 22, 42, 20, "c2", "c3", 40, 0.5),
      shape("bar", 70, 92, 90, -18, "c1", "c2", 36, 0.45),
      shape("triangle", 92, 58, 34, 15, "c3", "c2", 30, 0.5),
    ],
  },
  sakura: {
    dark: false,
    colors: {
      bg: "#fff1f4",
      text: "#3b1f2b",
      muted: "#7d4d60",
      surface: "#ffffff",
      surface2: "#ffe4ea",
      line: "#f4b9c8",
      accent: "#be185d",
      onAccent: "#ffffff",
      ink: "#9d174d",
      c1: "#ff8fb1",
      c2: "#ffc2d6",
      c3: "#c9a7ff",
      confetti: ["#ec4899", "#f9a8d4", "#a78bfa", "#f59e0b"],
    },
    shapes: [
      shape("hex", 12, 14, 64, 10, "c1", "c2", 46, 0.55),
      shape("circle", 88, 30, 46, 0, "c2", "c3", 40, 0.6),
      shape("circle", 74, 72, 70, 0, "c3", "c1", 55, 0.45),
      shape("ring", 22, 86, 50, 0, "c1", "c3", 20, 0.5),
      shape("diamond", 50, 50, 24, 45, "c2", "c1", 30, 0.4),
    ],
  },
  mint: {
    dark: false,
    colors: {
      bg: "#ecfdf5",
      text: "#123524",
      muted: "#40705a",
      surface: "#ffffff",
      surface2: "#d1fae5",
      line: "#9fe0c0",
      accent: "#047857",
      onAccent: "#ffffff",
      ink: "#065f46",
      c1: "#6ee7b7",
      c2: "#a7f3d0",
      c3: "#7dd3fc",
      confetti: ["#10b981", "#34d399", "#0ea5e9", "#fbbf24"],
    },
    shapes: [
      shape("triangle", 20, 18, 76, -10, "c1", "c2", 48, 0.5),
      shape("triangle", 86, 80, 84, 170, "c2", "c3", 52, 0.5),
      shape("square", 90, 16, 36, 25, "c3", "c1", 34, 0.5),
      shape("circle", 10, 70, 44, 0, "c2", "c1", 40, 0.5),
      shape("bar", 55, 48, 70, 60, "c1", "c3", 40, 0.35),
    ],
  },
  lemon: {
    dark: false,
    colors: {
      bg: "#fffbe6",
      text: "#3a2f05",
      muted: "#715f1a",
      surface: "#ffffff",
      surface2: "#fff1b8",
      line: "#f0d768",
      accent: "#a16207",
      onAccent: "#ffffff",
      ink: "#854d0e",
      c1: "#fde047",
      c2: "#fdba74",
      c3: "#fca5a5",
      confetti: ["#eab308", "#f97316", "#84cc16", "#ef4444"],
    },
    shapes: [
      shape("bar", 20, 15, 80, -30, "c1", "c2", 28, 0.55),
      shape("bar", 70, 35, 70, -30, "c2", "c3", 28, 0.5),
      shape("bar", 40, 80, 90, -30, "c3", "c1", 28, 0.5),
      shape("circle", 88, 10, 36, 0, "c1", "c3", 36, 0.55),
      shape("hex", 12, 62, 44, 15, "c2", "c1", 36, 0.5),
    ],
  },
  peach: {
    dark: false,
    colors: {
      bg: "#fff4ec",
      text: "#3d1f10",
      muted: "#7f523a",
      surface: "#ffffff",
      surface2: "#ffe3d1",
      line: "#f7c3a3",
      accent: "#c2410c",
      onAccent: "#ffffff",
      ink: "#9a3412",
      c1: "#fb923c",
      c2: "#fdba74",
      c3: "#f472b6",
      confetti: ["#f97316", "#fb7185", "#fbbf24", "#a855f7"],
    },
    shapes: [
      shape("circle", 50, 100, 110, 0, "c1", "c2", 60, 0.6),
      shape("ring", 50, 100, 80, 0, "c3", "c1", 24, 0.45),
      shape("ring", 50, 100, 50, 0, "c2", "c3", 18, 0.45),
      shape("diamond", 14, 16, 36, 10, "c2", "c3", 36, 0.5),
      shape("circle", 90, 22, 34, 0, "c3", "c1", 34, 0.5),
    ],
  },
  lavender: {
    dark: false,
    colors: {
      bg: "#f5f0ff",
      text: "#2a1a4a",
      muted: "#65508e",
      surface: "#ffffff",
      surface2: "#e9defc",
      line: "#c9b6f2",
      accent: "#7c3aed",
      onAccent: "#ffffff",
      ink: "#6d28d9",
      c1: "#a78bfa",
      c2: "#d8b4fe",
      c3: "#93c5fd",
      confetti: ["#8b5cf6", "#c084fc", "#60a5fa", "#f472b6"],
    },
    shapes: [
      shape("diamond", 22, 20, 70, 0, "c1", "c2", 46, 0.5),
      shape("diamond", 80, 68, 86, 0, "c2", "c3", 52, 0.5),
      shape("circle", 84, 12, 36, 0, "c3", "c1", 34, 0.55),
      shape("bar", 14, 84, 70, 25, "c2", "c1", 34, 0.45),
      shape("ring", 50, 50, 60, 0, "c1", "c3", 20, 0.25),
    ],
  },
  aqua: {
    dark: false,
    colors: {
      bg: "#ecfeff",
      text: "#0b3340",
      muted: "#3f6f7e",
      surface: "#ffffff",
      surface2: "#cffafe",
      line: "#8fdbe6",
      accent: "#0e7490",
      onAccent: "#ffffff",
      ink: "#155e75",
      c1: "#22d3ee",
      c2: "#5eead4",
      c3: "#a5b4fc",
      confetti: ["#06b6d4", "#14b8a6", "#6366f1", "#f59e0b"],
    },
    shapes: [
      shape("bar", 30, 12, 90, 0, "c1", "c2", 30, 0.5),
      shape("bar", 70, 26, 80, 0, "c2", "c3", 30, 0.45),
      shape("bar", 25, 88, 90, 0, "c3", "c1", 30, 0.5),
      shape("hex", 88, 70, 48, 0, "c1", "c3", 40, 0.5),
      shape("ring", 10, 48, 44, 0, "c2", "c1", 18, 0.5),
    ],
  },
  sand: {
    dark: false,
    colors: {
      bg: "#faf5ec",
      text: "#33261a",
      muted: "#745f49",
      surface: "#fffdf8",
      surface2: "#f1e6d3",
      line: "#dcc9a8",
      accent: "#92400e",
      onAccent: "#ffffff",
      ink: "#78350f",
      c1: "#d6a46a",
      c2: "#f2c9a0",
      c3: "#c7b299",
      confetti: ["#b45309", "#d97706", "#65a30d", "#be123c"],
    },
    shapes: [
      shape("square", 18, 16, 56, 20, "c1", "c2", 44, 0.5),
      shape("square", 80, 70, 70, -15, "c2", "c3", 50, 0.5),
      shape("circle", 86, 14, 40, 0, "c3", "c1", 38, 0.5),
      shape("triangle", 12, 84, 46, 0, "c1", "c3", 36, 0.45),
      shape("ring", 60, 40, 34, 0, "c2", "c1", 16, 0.3),
    ],
  },
  midnight: {
    dark: true,
    colors: {
      bg: "#0b1020",
      text: "#eef0ff",
      muted: "#a2a9cc",
      surface: "#151b34",
      surface2: "#1d2547",
      line: "#313a6b",
      accent: "#8b9bff",
      onAccent: "#0b1020",
      ink: "#b4beff",
      c1: "#5b6cff",
      c2: "#a855f7",
      c3: "#22d3ee",
      confetti: ["#818cf8", "#c084fc", "#22d3ee", "#f472b6"],
    },
    shapes: [
      shape("circle", 80, 15, 80, 0, "c1", "c2", 56, 0.6),
      shape("ring", 14, 70, 76, 0, "c2", "c3", 20, 0.55),
      shape("triangle", 70, 85, 44, 160, "c3", "c1", 40, 0.5),
      shape("diamond", 22, 20, 36, 25, "c1", "c3", 36, 0.5),
      shape("bar", 50, 50, 80, -30, "c2", "c1", 44, 0.25),
    ],
  },
  ember: {
    dark: true,
    colors: {
      bg: "#1a0b10",
      text: "#fff0f0",
      muted: "#d1a3ab",
      surface: "#2a1219",
      surface2: "#381a24",
      line: "#5e2c3b",
      accent: "#fb7185",
      onAccent: "#2a0a12",
      ink: "#fda4af",
      c1: "#f43f5e",
      c2: "#fb923c",
      c3: "#a855f7",
      confetti: ["#fb7185", "#fb923c", "#f43f5e", "#fbbf24"],
    },
    shapes: [
      shape("hex", 85, 18, 70, 20, "c1", "c2", 48, 0.55),
      shape("triangle", 14, 24, 52, -15, "c2", "c3", 40, 0.5),
      shape("circle", 20, 86, 70, 0, "c1", "c3", 55, 0.5),
      shape("diamond", 78, 76, 40, 10, "c3", "c2", 38, 0.55),
      shape("ring", 50, 52, 64, 0, "c2", "c1", 18, 0.3),
    ],
  },
};

/**
 * モードの配色を、CSS 変数にして返す。画面全体の外枠の `style` に渡すと、その中の全部の部品が、この色を使える。
 */
export function themeVars(id: ThemeId): CSSProperties {
  const { dark, colors } = THEME_STYLES[id];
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
