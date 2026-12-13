/**
 * LLM にさせる仕事(llm.ts)のテスト。実際の LLM は呼ばず、応答を差し替える。
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { generateJson } from "@/lib/gemini";
import { extractTaste, readFirstInput } from "./llm";
import { EMPTY_TASTE } from "./schema";

vi.mock("@/lib/gemini", () => ({ generateJson: vi.fn() }));

beforeEach(() => {
  vi.resetAllMocks();
  // 失敗の場合のテストで、ログが出力されないようにする
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("readFirstInput", () => {
  it("読み取れた項目だけを返す", async () => {
    vi.mocked(generateJson).mockResolvedValue({
      shopQuery: "店A 渋谷",
      dishName: "味噌ラーメン",
      rating: 4,
      comment: null,
    });

    expect(await readFirstInput("渋谷の店Aで味噌ラーメン。星4")).toEqual({
      shopQuery: "店A 渋谷",
      values: { dishName: "味噌ラーメン", rating: 4 },
    });
  });

  it("入力に無い言い回しの料理名や感想は、使わない", async () => {
    vi.mocked(generateJson).mockResolvedValue({
      shopQuery: "店A",
      dishName: "特製味噌ラーメン",
      rating: null,
      comment: "とても美味しかった",
    });

    expect((await readFirstInput("店Aで味噌。うまかった")).values).toEqual({});
  });

  it("LLM が失敗したら、入力をそのまま検索語にする", async () => {
    vi.mocked(generateJson).mockRejectedValue(new Error("失敗"));

    expect(await readFirstInput("店A 渋谷")).toEqual({
      shopQuery: "店A 渋谷",
      values: {},
    });
  });
});

describe("extractTaste", () => {
  it("LLM が失敗したら、すべて null にする", async () => {
    vi.mocked(generateJson).mockRejectedValue(new Error("失敗"));
    expect(await extractTaste("味噌", "うまい")).toEqual(EMPTY_TASTE);
  });
});
