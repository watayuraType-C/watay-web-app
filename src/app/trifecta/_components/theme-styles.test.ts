/**
 * カラーモードの定義(theme-styles.ts)のテスト。
 * 特に、全モードで、文字が背景に対して読めるだけのコントラスト比があることを、機械的に確かめる。
 */
import { describe, expect, it } from "vitest";
import { contrast, over } from "@/components/game/contrast";
import { THEME_IDS, THEMES } from "@/features/trifecta/themes";
import { THEME_STYLES, themeVars } from "./theme-styles";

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
