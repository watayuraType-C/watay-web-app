/**
 * RANKITO のカラーモードごとの、配色と、背景の柄の定義。
 * 「紙のカードを、はっきりした色の台に広げる」見た目で、trifecta(淡い色・ぼかし・ガラス風)と区別する。
 */
import type { CSSProperties } from "react";
import { colorVars, type ThemeColors } from "@/components/game/theme-vars";
import type { ThemeId } from "@/features/rankito/themes";

/** 散らばったカード1枚。画面に対する中心の位置(左から%、上から%)と、傾き(度)。 */
type Scattered = readonly [x: number, y: number, rotate: number];

/** 1つのモードの見た目。 */
export type ThemeStyle = {
  /** 暗い背景か。 */
  dark: boolean;
  colors: ThemeColors;
  /** 紙のカードの上で使う、印と飾り枠の色(トランプのマークの色)。カードは、どのモードでも生成り色。 */
  suit: string;
  /** 台の柄。 */
  pattern: CSSProperties;
  /** 台に散らばったカード。 */
  scattered: readonly Scattered[];
};

/** 明るいモードで共通の、部品の色。インクで縁取った、生成り色の紙。 */
const PAPER = {
  text: "#2a211c",
  surface: "#fffaf0",
  line: "#2a211c",
  onAccent: "#ffffff",
};

/** 柄を、短く書くための関数。`size` は、1つの模様の大きさ(px)。 */
function tile(image: string, size?: number): CSSProperties {
  return {
    backgroundImage: image,
    backgroundSize: size ? `${size}px ${size}px` : undefined,
  };
}

/** 全モードの定義。明るめ8種類と、暗め2種類。色だけでなく、柄もモードごとに変えている。 */
export const THEME_STYLES: Record<ThemeId, ThemeStyle> = {
  // 水玉
  mustard: {
    dark: false,
    colors: {
      ...PAPER,
      bg: "#ffcf4a",
      muted: "#5f4a1c",
      surface2: "#ffecb3",
      accent: "#b3261e",
      ink: "#7f1712",
      c1: "#ffc021",
      c2: "#ffd970",
      c3: "#ff9f1c",
      confetti: ["#ffcf4a", "#e63946", "#1d8a99", "#ff8c42"],
    },
    suit: "#b3261e",
    pattern: tile("radial-gradient(#ffc021 28%, transparent 30%)", 30),
    scattered: [
      [6, 30, -18],
      [96, 62, 22],
      [20, 94, 40],
    ],
  },
  // 斜めの縞
  tomato: {
    dark: false,
    colors: {
      ...PAPER,
      bg: "#ffa18c",
      muted: "#5c2f25",
      surface2: "#ffe0d8",
      accent: "#95190f",
      ink: "#741008",
      c1: "#ff937b",
      c2: "#ffb5a4",
      c3: "#ff6b4a",
      confetti: ["#ff7a5c", "#2a9d8f", "#ffd166", "#c1121f"],
    },
    suit: "#b3200f",
    pattern: tile(
      "repeating-linear-gradient(45deg, #ff937b 0 16px, transparent 16px 32px)",
    ),
    scattered: [
      [92, 24, 14],
      [4, 58, -28],
      [82, 96, -12],
    ],
  },
  // 市松
  melon: {
    dark: false,
    colors: {
      ...PAPER,
      bg: "#83dfb1",
      muted: "#22513a",
      surface2: "#d5f5e4",
      accent: "#0a5c3d",
      ink: "#07482f",
      c1: "#73d6a4",
      c2: "#9ce8c2",
      c3: "#2fae78",
      confetti: ["#5fe0a5", "#ff5d73", "#ffd23f", "#0a8754"],
    },
    suit: "#0a6b47",
    pattern: tile(
      "conic-gradient(#73d6a4 25%, transparent 0 50%, #73d6a4 0 75%, transparent 0)",
      64,
    ),
    scattered: [
      [10, 18, 24],
      [95, 44, -20],
      [30, 88, -34],
    ],
  },
  // 泡(輪)
  ramune: {
    dark: false,
    colors: {
      ...PAPER,
      bg: "#8ad1f8",
      muted: "#1f4a66",
      surface2: "#d8effd",
      accent: "#143f8f",
      ink: "#0f3272",
      c1: "#74c5f3",
      c2: "#a6dcfa",
      c3: "#3a9bdc",
      confetti: ["#5bc0f8", "#ff6b6b", "#ffe066", "#3f61d8"],
    },
    suit: "#1b4fae",
    pattern: tile(
      "radial-gradient(transparent 36%, #74c5f3 38% 48%, transparent 50%)",
      72,
    ),
    scattered: [
      [94, 16, -16],
      [5, 44, 18],
      [90, 84, 32],
    ],
  },
  // 大小の水玉
  bubblegum: {
    dark: false,
    colors: {
      ...PAPER,
      bg: "#ffb0d2",
      muted: "#662845",
      surface2: "#ffe1ee",
      accent: "#97125b",
      ink: "#780c47",
      c1: "#ff9fc8",
      c2: "#ffc6df",
      c3: "#ff5fa2",
      confetti: ["#ff7ab8", "#4cc9f0", "#ffe14d", "#b5179e"],
    },
    suit: "#c2186f",
    pattern: {
      backgroundImage:
        "radial-gradient(#ff9fc8 40%, transparent 41%), radial-gradient(#ff9fc8 28%, transparent 30%)",
      backgroundSize: "84px 84px, 84px 84px",
      backgroundPosition: "0 0, 42px 42px",
    },
    scattered: [
      [4, 22, -30],
      [96, 50, 12],
      [12, 82, 16],
    ],
  },
  // ひし形
  grape: {
    dark: false,
    colors: {
      ...PAPER,
      bg: "#c8b8fc",
      muted: "#443470",
      surface2: "#e9e2ff",
      accent: "#4c1fa6",
      ink: "#3c1788",
      c1: "#baa7f8",
      c2: "#d8ccfd",
      c3: "#8b5cf6",
      confetti: ["#a78bfa", "#f72585", "#ffd60a", "#06d6a0"],
    },
    suit: "#5b27c4",
    pattern: tile(
      "linear-gradient(135deg, #baa7f8 25%, transparent 25%), linear-gradient(225deg, #baa7f8 25%, transparent 25%), linear-gradient(315deg, #baa7f8 25%, transparent 25%), linear-gradient(45deg, #baa7f8 25%, transparent 25%)",
      56,
    ),
    scattered: [
      [90, 30, 26],
      [8, 66, -14],
      [70, 98, 8],
    ],
  },
  // 放射状の光
  mikan: {
    dark: false,
    colors: {
      ...PAPER,
      bg: "#ffb65e",
      muted: "#5e3a10",
      surface2: "#ffe6c4",
      accent: "#1f3a93",
      ink: "#1a2f78",
      c1: "#ffa840",
      c2: "#ffc785",
      c3: "#f77f00",
      confetti: ["#ff9f1c", "#2ec4b6", "#1f3a93", "#e71d36"],
    },
    suit: "#b03d00",
    pattern: tile(
      "repeating-conic-gradient(from 0deg at 50% 24%, #ffa840 0 9deg, transparent 9deg 18deg)",
    ),
    scattered: [
      [5, 74, 20],
      [95, 88, -24],
    ],
  },
  // 方眼紙
  kraft: {
    dark: false,
    colors: {
      ...PAPER,
      bg: "#dfc49d",
      muted: "#574026",
      surface2: "#f3e5cd",
      accent: "#7a3412",
      ink: "#64290d",
      c1: "#d2b488",
      c2: "#e9d4b4",
      c3: "#a9713a",
      confetti: ["#e0a458", "#bc4749", "#386641", "#457b9d"],
    },
    suit: "#8f3b12",
    pattern: tile(
      "linear-gradient(#d2b488 2px, transparent 2px), linear-gradient(90deg, #d2b488 2px, transparent 2px)",
      32,
    ),
    scattered: [
      [8, 14, 12],
      [94, 36, -22],
      [6, 90, -10],
      [90, 92, 28],
    ],
  },
  // カジノの台。緑の布と、金の差し色
  casino: {
    dark: true,
    colors: {
      bg: "#0e4c37",
      text: "#f6f1e1",
      muted: "#b9d3c5",
      surface: "#0a3526",
      surface2: "#15543e",
      line: "#d9ae45",
      accent: "#f2c14e",
      onAccent: "#2a1c00",
      ink: "#ffd777",
      c1: "#125641",
      c2: "#13583f",
      c3: "#d9ae45",
      confetti: ["#f2c14e", "#e63946", "#f6f1e1", "#2fae78"],
    },
    suit: "#a8141f",
    pattern: tile(
      "repeating-linear-gradient(45deg, #125641 0 2px, transparent 2px 26px), repeating-linear-gradient(-45deg, #125641 0 2px, transparent 2px 26px)",
    ),
    scattered: [
      [94, 20, 20],
      [6, 48, -16],
      [88, 82, -30],
    ],
  },
  // ゲームセンター。紺の地に、光る升目
  arcade: {
    dark: true,
    colors: {
      bg: "#1c1940",
      text: "#f4f1ff",
      muted: "#bdb7e6",
      surface: "#120f2e",
      surface2: "#2b2660",
      line: "#6d62d6",
      accent: "#ff77a8",
      onAccent: "#2b0416",
      ink: "#ff9fc1",
      c1: "#2a2560",
      c2: "#28235a",
      c3: "#27e1c1",
      confetti: ["#ff77a8", "#27e1c1", "#ffe66d", "#7b6cff"],
    },
    suit: "#5427cf",
    pattern: tile(
      "linear-gradient(#2a2560 2px, transparent 2px), linear-gradient(90deg, #2a2560 2px, transparent 2px)",
      44,
    ),
    scattered: [
      [6, 26, -22],
      [95, 58, 16],
      [16, 92, 30],
    ],
  },
};

/** モードの配色を、CSS 変数にして返す。`--rk-suit` は、紙のカード(globals.css の rk-card)が使う。 */
export function themeVars(id: ThemeId): CSSProperties {
  const { dark, colors, suit } = THEME_STYLES[id];
  return { ...colorVars(colors, dark), "--rk-suit": suit } as CSSProperties;
}
