/**
 * 提案の処理(recommend.ts)と、応答の取り出し(gemini.ts)のテスト。実際の LLM は呼ばない。
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { generateWithSearch, parseGroundedSteps } from "@/lib/gemini";
import { buildSearchInput, recommendShops } from "./recommend";
import { listAllLogs } from "./repository";

vi.mock("./repository", () => ({ listAllLogs: vi.fn() }));
vi.mock("@/lib/gemini", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/gemini")>()),
  generateWithSearch: vi.fn(),
}));

beforeEach(() => {
  vi.resetAllMocks();
});

/** DB から読んだ形の記録。 */
const row = {
  id: "log-id",
  userId: "user-id",
  placeId: "place-id",
  dishName: "味噌ラーメン",
  rating: 5,
  comment: "濃厚で最高",
  taste: { ramenType: "味噌", richness: null },
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe("buildSearchInput", () => {
  it("好みの情報だけを渡し、IDは渡さない", () => {
    const input = buildSearchInput("渋谷駅", "", [row]);

    expect(input).toContain("渋谷駅");
    expect(input).toContain("濃厚で最高");
    expect(input).not.toMatch(/log-id|user-id|place-id|richness/);
  });
});

describe("recommendShops", () => {
  it("記録が無ければ、LLM を呼ばない", async () => {
    vi.mocked(listAllLogs).mockResolvedValue([]);

    expect(await recommendShops("user-id", "渋谷駅", "")).toEqual({
      status: "noLogs",
    });
    expect(generateWithSearch).not.toHaveBeenCalled();
  });

  it("本人の記録を読み込んで、提案してもらう", async () => {
    vi.mocked(listAllLogs).mockResolvedValue([row]);

    await recommendShops("user-id", "渋谷駅", "あっさり");

    expect(listAllLogs).toHaveBeenCalledWith("user-id");
    expect(vi.mocked(generateWithSearch).mock.calls[0][0].input).toContain(
      "あっさり",
    );
  });
});

/** 回答、参照元、検索候補がそろった応答。 */
const steps = [
  { type: "google_search_result", result: [{ search_suggestions: "<div/>" }] },
  {
    type: "model_output",
    content: [
      {
        type: "text",
        text: "回答",
        annotations: [
          { type: "url_citation", title: "a.jp", url: "https://a.jp/1" },
          { type: "url_citation", title: "a.jp", url: "https://a.jp/1" },
        ],
      },
    ],
  },
];

describe("parseGroundedSteps", () => {
  it("回答はそのまま、参照元は重複を除いて取り出す", () => {
    expect(parseGroundedSteps(steps)).toEqual({
      text: "回答",
      sources: [{ title: "a.jp", url: "https://a.jp/1" }],
      suggestions: ["<div/>"],
    });
  });

  it("検索候補が無ければ、例外にする", () => {
    expect(() => parseGroundedSteps([steps[1]])).toThrow();
  });
});
