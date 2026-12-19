/**
 * カラーモードの定義(theme-styles.ts)のテスト。
 * 特に、全モードで、文字が背景に対して読めるだけのコントラスト比があることを、機械的に確かめる。
 */
import { describe, expect, it } from "vitest";
import { THEME_IDS, THEMES } from "@/features/trifecta/themes";
import { THEME_STYLES, themeVars } from "./theme-styles";

/** `#rrggbb` を、0〜1 の赤・緑・青にする。 */
function rgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => v / 255) as [
    number,
    number,
    number,
  ];
}

/** 色の明るさ(相対輝度。WCAG の定義)。 */
function luminance(hex: string): number {
  const [r, g, b] = rgb(hex).map((v) =>
    v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4),
  );
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** 2色のコントラスト比(1〜21)。 */
function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** `a` を、`b` の上に、`alpha`(0〜1)の濃さで重ねた色。半透明のカードの上の文字を、見積もるため。 */
function over(a: string, b: string, alpha: number): string {
  const [ar, ag, ab] = rgb(a);
  const [br, bg, bb] = rgb(b);
  const mix = (x: number, y: number) =>
    Math.round((x * alpha + y * (1 - alpha)) * 255);
  return (
    "#" +
    [mix(ar, br), mix(ag, bg), mix(ab, bb)]
      .map((v) => v.toString(16).padStart(2, "0"))
      .join("")
  );
}

/** 本文の文字に求める、コントラスト比の下限(WCAG AA)。 */
const BODY = 4.5;
/** 大きい文字・図形に求める、下限。 */
const LARGE = 3;

describe("カラーモードの定義", () => {
  it("themes.ts の全モードに、定義がある(10種類)", () => {
    expect(Object.keys(THEME_STYLES).sort()).toEqual([...THEME_IDS].sort());
    expect(THEMES).toHaveLength(10);
  });

  it("明るめが8種類、暗めが2種類", () => {
    const dark = Object.values(THEME_STYLES).filter((s) => s.dark).length;
    expect(dark).toBe(2);
  });

  it("色は、すべて #rrggbb の形", () => {
    for (const [id, style] of Object.entries(THEME_STYLES)) {
      for (const [name, value] of Object.entries(style.colors)) {
        for (const color of Array.isArray(value) ? value : [value]) {
          expect(color, `${id}.${name}`).toMatch(/^#[0-9a-f]{6}$/);
        }
      }
    }
  });

  it("モードごとに、背景の図形の配置が違う(色だけの違いではない)", () => {
    const layouts = Object.values(THEME_STYLES).map((s) =>
      JSON.stringify(
        s.shapes.map(({ kind, x, y, size, rotate }) => [
          kind,
          x,
          y,
          size,
          rotate,
        ]),
      ),
    );
    expect(new Set(layouts).size).toBe(10);
    for (const style of Object.values(THEME_STYLES)) {
      expect(style.shapes.length).toBeGreaterThanOrEqual(4);
      for (const s of style.shapes) {
        expect(s.opacity).toBeGreaterThan(0);
        expect(s.opacity).toBeLessThanOrEqual(0.65);
      }
    }
  });

  it("CSS 変数に、全項目が入る", () => {
    for (const id of THEME_IDS) {
      const vars = themeVars(id) as Record<string, string>;
      for (const key of [
        "--tf-bg",
        "--tf-text",
        "--tf-muted",
        "--tf-surface",
        "--tf-surface2",
        "--tf-line",
        "--tf-accent",
        "--tf-on-accent",
        "--tf-ink",
        "--tf-c1",
        "--tf-c2",
        "--tf-c3",
        "--tf-k1",
        "--tf-k4",
      ]) {
        expect(vars[key], `${id} ${key}`).toBeTruthy();
      }
    }
  });
});

describe.each(THEME_IDS)("%s: 読みやすさ(コントラスト比)", (id) => {
  const c = THEME_STYLES[id].colors;
  // カードは、背景に72%の濃さで重なる(globals.css の tf-glass)。その上の色で見積もる
  const card = over(c.surface, c.bg, 0.72);
  const row = over(c.surface2, card, 0.6);

  it("本文は、背景・カード・行の上で、4.5以上", () => {
    for (const bg of [c.bg, card, row]) {
      expect(contrast(c.text, bg), `text on ${bg}`).toBeGreaterThanOrEqual(
        BODY,
      );
    }
  });

  it("補助の文字は、背景・カード・行の上で、4.5以上", () => {
    for (const bg of [c.bg, card, row]) {
      expect(contrast(c.muted, bg), `muted on ${bg}`).toBeGreaterThanOrEqual(
        BODY,
      );
    }
  });

  it("強調の文字(ink)は、背景・カード・行の上で、4.5以上", () => {
    for (const bg of [c.bg, card, row]) {
      expect(contrast(c.ink, bg), `ink on ${bg}`).toBeGreaterThanOrEqual(BODY);
    }
  });

  it("強調色の上の文字は、4.5以上", () => {
    expect(contrast(c.onAccent, c.accent)).toBeGreaterThanOrEqual(BODY);
  });

  it("強調色は、背景・カードの上で、図形として3以上(順位のバッジ・枠線が見分けられる)", () => {
    for (const bg of [c.bg, card]) {
      expect(contrast(c.accent, bg), `accent on ${bg}`).toBeGreaterThanOrEqual(
        LARGE,
      );
    }
  });
});
