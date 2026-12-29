/**
 * 入力の検査(schema.ts)のテスト。
 */
import { describe, expect, it } from "vitest";
import { THEMES } from "@/features/trifecta/themes";
import {
  normalizeTableName,
  picksSchema,
  startRoundSchema,
  tableNameSchema,
} from "./schema";

/** 正しい出題の例。 */
const valid = {
  question: "好きな季節は?",
  options: ["春", "夏", "秋", "冬", "梅雨", "初夏", "晩秋"],
  ownerUserId: "u1",
};

describe("テーブル名", () => {
  it("前後の空白を除き、全角・半角をそろえる", () => {
    expect(normalizeTableName("  ＡＢＣ　１２３ ")).toBe("ABC 123");
    expect(tableNameSchema.parse(" ＡＢＣ ")).toBe("ABC");
  });

  it("大文字小文字は区別する", () => {
    expect(tableNameSchema.parse("abc")).not.toBe(tableNameSchema.parse("ABC"));
  });

  it("空と、31文字以上は拒否する", () => {
    expect(tableNameSchema.safeParse("   ").success).toBe(false);
    expect(tableNameSchema.safeParse("あ".repeat(30)).success).toBe(true);
    expect(tableNameSchema.safeParse("あ".repeat(31)).success).toBe(false);
  });
});

describe("出題", () => {
  it("正しい内容を通し、前後の空白は除く", () => {
    const result = startRoundSchema.parse({
      ...valid,
      question: "  好きな季節は?  ",
    });
    expect(result.question).toBe("好きな季節は?");
  });

  it.each([
    ["質問が空", { question: " " }],
    ["選択肢が6個", { options: valid.options.slice(0, 6) }],
    ["選択肢が8個", { options: [...valid.options, "x"] }],
    [
      "空欄の選択肢",
      { options: ["春", "夏", "秋", "冬", "梅雨", "初夏", " "] },
    ],
    [
      "重複(空白違い)",
      { options: ["春", "夏", "秋", "冬", "梅雨", "初夏", "春 "] },
    ],
    [
      "重複(全角・半角違い)",
      { options: ["ａ", "夏", "秋", "冬", "梅雨", "初夏", "a"] },
    ],
    [
      "301文字の選択肢",
      { options: ["あ".repeat(301), ...valid.options.slice(1)] },
    ],
    ["301文字の質問", { question: "あ".repeat(301) }],
    ["オーナーが空", { ownerUserId: "" }],
  ])("%s は拒否する", (_name, override) => {
    expect(startRoundSchema.safeParse({ ...valid, ...override }).success).toBe(
      false,
    );
  });

  it("300文字の質問と選択肢は通す(長文の出題もある)", () => {
    const options = ["あ".repeat(300), ...valid.options.slice(1)];
    expect(
      startRoundSchema.safeParse({
        ...valid,
        question: "あ".repeat(300),
        options,
      }).success,
    ).toBe(true);
  });

  it("改行を含む文章も通す", () => {
    const options = ["一行目\n二行目", ...valid.options.slice(1)];
    expect(startRoundSchema.safeParse({ ...valid, options }).success).toBe(
      true,
    );
  });
});

describe("カラーモード", () => {
  it("10種類が定義され、idは重複しない", () => {
    expect(THEMES).toHaveLength(10);
    expect(new Set(THEMES.map((theme) => theme.id)).size).toBe(10);
  });

  it("定義された種類は通し、省略したら既定(sky)になる", () => {
    for (const { id } of THEMES) {
      expect(startRoundSchema.parse({ ...valid, theme: id }).theme).toBe(id);
    }
    expect(startRoundSchema.parse(valid).theme).toBe("sky");
  });

  it.each([
    ["定義にない名前", "neon"],
    ["空", ""],
    ["大文字", "SKY"],
    ["数値", 3],
  ])("%s は拒否する", (_name, theme) => {
    expect(startRoundSchema.safeParse({ ...valid, theme }).success).toBe(false);
  });
});

describe("回答", () => {
  it("0〜6を1回ずつ並べた7つ(並べ替え)を通す", () => {
    expect(picksSchema.parse([6, 0, 3, 1, 2, 5, 4])).toEqual([
      6, 0, 3, 1, 2, 5, 4,
    ]);
    expect(picksSchema.safeParse([0, 1, 2, 3, 4, 5, 6]).success).toBe(true);
  });

  it.each([
    ["3つだけ(古い形式)", [0, 1, 2]],
    ["6つ", [0, 1, 2, 3, 4, 5]],
    ["8つ", [0, 1, 2, 3, 4, 5, 6, 0]],
    ["重複(7つ)", [1, 1, 2, 3, 4, 5, 6]],
    ["7(範囲外)", [0, 1, 2, 3, 4, 5, 7]],
    ["負の数", [-1, 1, 2, 3, 4, 5, 6]],
    ["小数", [0, 1, 2, 3, 4, 5, 1.5]],
    ["文字列", ["0", "1", "2", "3", "4", "5", "6"]],
  ])("%s は拒否する", (_name, picks) => {
    expect(picksSchema.safeParse(picks).success).toBe(false);
  });
});
