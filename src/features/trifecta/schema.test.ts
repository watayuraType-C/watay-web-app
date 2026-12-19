/**
 * 入力の検査(schema.ts)のテスト。
 */
import { describe, expect, it } from "vitest";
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
    ["質問が101文字", { question: "あ".repeat(101) }],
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
      "201文字の選択肢",
      { options: ["あ".repeat(201), ...valid.options.slice(1)] },
    ],
    ["オーナーが空", { ownerUserId: "" }],
  ])("%s は拒否する", (_name, override) => {
    expect(startRoundSchema.safeParse({ ...valid, ...override }).success).toBe(
      false,
    );
  });

  it("200文字の選択肢は通す(文章の選択肢もある)", () => {
    const options = ["あ".repeat(200), ...valid.options.slice(1)];
    expect(startRoundSchema.safeParse({ ...valid, options }).success).toBe(
      true,
    );
  });
});

describe("回答", () => {
  it("0〜6の整数3つ(重複なし)を通す", () => {
    expect(picksSchema.parse([6, 0, 3])).toEqual([6, 0, 3]);
  });

  it.each([
    ["2つ", [0, 1]],
    ["4つ", [0, 1, 2, 3]],
    ["重複", [1, 1, 2]],
    ["7", [0, 1, 7]],
    ["負の数", [-1, 1, 2]],
    ["小数", [0, 1, 1.5]],
    ["文字列", ["0", "1", "2"]],
  ])("%s は拒否する", (_name, picks) => {
    expect(picksSchema.safeParse(picks).success).toBe(false);
  });
});
