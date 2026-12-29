/**
 * RANKITO のカラーモードの定義(theme-styles.ts)のテスト。
 * 特に、全モードで、文字が背景や柄に対して読めるだけのコントラスト比があることを確かめる。
 */
import { describe, expect, it } from "vitest";
import { THEMES as TRIFECTA_THEMES } from "@/features/trifecta/themes";
import { contrast } from "@/components/game/contrast";
import { THEME_IDS, THEMES } from "@/features/rankito/themes";
import { THEME_STYLES } from "./theme-styles";

/** 紙のカードの色(globals.css の rk-card)。 */
const PAPER = { surface: "#fffaf0", muted: "#6b5a4e", surface2: "#f1e5cf" };

describe("カラーモードの定義", () => {
  it("10種類(暗めは2種類)で、trifecta とは、名前も種類も重ならない", () => {
    expect(THEMES).toHaveLength(10);
    expect(Object.values(THEME_STYLES).filter((s) => s.dark)).toHaveLength(2);
    const others = TRIFECTA_THEMES.flatMap((t) => [t.id, t.name]) as string[];
    for (const { id, name } of THEMES) {
      expect(others).not.toContain(id);
      expect(others).not.toContain(name);
    }
  });

  it("モードごとに、柄が違う(色だけの違いではない)", () => {
    const patterns = Object.values(THEME_STYLES).map((s) =>
      JSON.stringify(s.pattern).replace(/#[0-9a-f]{6}/g, ""),
    );
    expect(new Set(patterns).size).toBe(10);
  });
});

describe.each(THEME_IDS)("%s: 読みやすさ(コントラスト比)", (id) => {
  const { colors: c, suit } = THEME_STYLES[id];

  it("文字は、台・柄・散らばったカード・面の上で、4.5以上", () => {
    for (const bg of [c.bg, c.c1, c.c2, c.surface, c.surface2]) {
      for (const text of [c.text, c.muted, c.ink]) {
        expect(contrast(text, bg), `${text} on ${bg}`).toBeGreaterThanOrEqual(
          4.5,
        );
      }
    }
  });

  it("ボタンの文字は4.5以上、ボタンの色は、台と面の上で3以上", () => {
    expect(contrast(c.onAccent, c.accent)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(c.accent, c.bg)).toBeGreaterThanOrEqual(3);
    expect(contrast(c.accent, c.surface)).toBeGreaterThanOrEqual(3);
  });

  it("紙のカードの上の、印と補助の文字は、4.5以上", () => {
    for (const bg of [PAPER.surface, PAPER.surface2]) {
      expect(contrast(suit, bg)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(PAPER.muted, bg)).toBeGreaterThanOrEqual(4.5);
    }
  });
});
