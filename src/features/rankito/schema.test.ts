/**
 * RANKITO の入力の検査(schema.ts)のテスト。
 */
import { describe, expect, it } from "vitest";
import { hintSchema, orderSchema, startRoundSchema } from "./schema";

const valid = {
  topic: "無人島に持っていきたいもの",
  lowLabel: "いらない",
  highLabel: "絶対ほしい",
  playerIds: ["a", "b"],
  theme: "melon",
};

describe("startRoundSchema", () => {
  it("正しい内容を通し、前後の空白を除く", () => {
    const parsed = startRoundSchema.parse({ ...valid, topic: "  お題  " });
    expect(parsed.topic).toBe("お題");
  });

  it.each([
    ["お題が空", { topic: "  " }],
    ["お題が長すぎる", { topic: "あ".repeat(101) }],
    ["1の意味が空", { lowLabel: "" }],
    ["100の意味が長すぎる", { highLabel: "あ".repeat(31) }],
    ["1人だけ", { playerIds: ["a"] }],
    ["同じ人が2回", { playerIds: ["a", "a"] }],
    ["11人", { playerIds: Array.from({ length: 11 }, (_, i) => `u${i}`) }],
    ["定義にないカラーモード", { theme: "neon" }],
  ])("%s は拒否する", (_name, change) => {
    expect(startRoundSchema.safeParse({ ...valid, ...change }).success).toBe(
      false,
    );
  });
});

describe("hintSchema・orderSchema", () => {
  it("たとえは、1〜50文字", () => {
    expect(hintSchema.safeParse(" ").success).toBe(false);
    expect(hintSchema.safeParse("あ".repeat(50)).success).toBe(true);
    expect(hintSchema.safeParse("あ".repeat(51)).success).toBe(false);
  });

  it("並びに、同じ人は2回入れられない", () => {
    expect(orderSchema.safeParse(["a", "b"]).success).toBe(true);
    expect(orderSchema.safeParse(["a", "a"]).success).toBe(false);
  });
});
