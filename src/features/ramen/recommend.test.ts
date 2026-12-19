/**
 * 提案の処理(recommend.ts)と、応答の取り出し(gemini.ts)のテスト。実際の LLM と地図の API は呼ばない。
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { generateGroundedJson, parseGroundedJson } from "@/lib/gemini";
import { z } from "zod";
import { findCandidates, type Candidate } from "./candidates";
import { buildCards, buildSearchInput, recommendShops } from "./recommend";
import { listAllLogs } from "./repository";
import { EMPTY_TASTE } from "./schema";

vi.mock("./repository", () => ({ listAllLogs: vi.fn() }));
vi.mock("./candidates", () => ({ findCandidates: vi.fn() }));
vi.mock("@/lib/gemini", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/gemini")>()),
  generateGroundedJson: vi.fn(),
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

/** 検索の出発地。 */
const origin = { label: "渋谷駅", latitude: 35.658, longitude: 139.7016 };

/** 地図から集めた候補。 */
const candidates: Candidate[] = [
  {
    placeId: "pA",
    name: "店A",
    primaryType: "ramen_restaurant",
    driveMinutes: 5,
  },
  { placeId: "pB", name: "店B", primaryType: null, driveMinutes: 12 },
  { placeId: "pC", name: "店C", primaryType: null, driveMinutes: 15 },
];

/** LLM が返す、1件分の提案。 */
function item(candidateId: string) {
  return {
    candidateId,
    matchLevel: "high" as const,
    reason: "濃厚が好きだから",
    expectedTaste: EMPTY_TASTE,
    caution: null,
  };
}

describe("buildSearchInput", () => {
  it("好みと候補の情報だけを渡し、記録のIDや場所IDは渡さない", () => {
    const input = buildSearchInput("渋谷駅", 20, "", [row], candidates);

    expect(input).toContain("渋谷駅");
    expect(input).toContain("車で20分以内");
    expect(input).toContain("濃厚で最高");
    expect(input).toContain("c1: 店A(ramen_restaurant、車で約5分)");
    expect(input).not.toMatch(/log-id|user-id|place-id|pA|richness/);
  });
});

describe("buildCards", () => {
  it("候補と突き合わせて、店名・所要時間・地図のURLを付ける", () => {
    const [card] = buildCards([item("c2")], candidates);

    expect(card).toMatchObject({
      placeId: "pB",
      name: "店B",
      driveMinutes: 12,
    });
    expect(card.mapsUrl).toContain("query_place_id=pB");
  });

  it("候補にない ID は、例外にする", () => {
    expect(() => buildCards([item("c9")], candidates)).toThrow();
  });

  it("同じ店が重複したら、例外にする", () => {
    expect(() => buildCards([item("c1"), item("c1")], candidates)).toThrow();
  });
});

describe("recommendShops", () => {
  it("記録が無ければ、地図も LLM も呼ばない", async () => {
    vi.mocked(listAllLogs).mockResolvedValue([]);

    expect(await recommendShops("user-id", origin, 20, "")).toEqual({
      status: "noLogs",
    });
    expect(findCandidates).not.toHaveBeenCalled();
    expect(generateGroundedJson).not.toHaveBeenCalled();
  });

  it("範囲内に店が無ければ、LLM を呼ばない", async () => {
    vi.mocked(listAllLogs).mockResolvedValue([row]);
    vi.mocked(findCandidates).mockResolvedValue([]);

    expect(await recommendShops("user-id", origin, 20, "")).toEqual({
      status: "noCandidates",
    });
    expect(generateGroundedJson).not.toHaveBeenCalled();
  });

  it("本人の記録と候補を渡して、カードにして返す", async () => {
    vi.mocked(listAllLogs).mockResolvedValue([row]);
    vi.mocked(findCandidates).mockResolvedValue(candidates);
    vi.mocked(generateGroundedJson).mockResolvedValue({
      data: {
        recommendations: [item("c1"), item("c3")],
        summary: "こんにちは",
      },
      sources: [],
      suggestions: [],
    });

    const result = await recommendShops("user-id", origin, 20, "あっさり");

    expect(listAllLogs).toHaveBeenCalledWith("user-id");
    expect(vi.mocked(generateGroundedJson).mock.calls[0][0].input).toContain(
      "あっさり",
    );
    expect(result).toMatchObject({ status: "ok", summary: "こんにちは" });
    if (result.status === "ok") {
      expect(result.cards.map((c) => c.name)).toEqual(["店A", "店C"]);
    }
  });
});

/** 回答、参照元、検索候補がそろった応答。 */
const schema = z.object({ value: z.string() });
const steps = [
  { type: "google_search_result", result: [{ search_suggestions: "<div/>" }] },
  {
    type: "model_output",
    content: [
      {
        type: "text",
        text: '{"value":"回答"}',
        annotations: [
          { type: "url_citation", title: "a.jp", url: "https://a.jp/1" },
          { type: "url_citation", title: "a.jp", url: "https://a.jp/1" },
          { type: "url_citation", title: "危険", url: "http://insecure.jp" },
        ],
      },
    ],
  },
];

describe("parseGroundedJson", () => {
  it("回答、参照元(重複と https 以外を除く)、検索候補を取り出す", () => {
    expect(parseGroundedJson(steps, schema)).toEqual({
      data: { value: "回答" },
      sources: [{ title: "a.jp", url: "https://a.jp/1" }],
      suggestions: ["<div/>"],
    });
  });

  it("参照元や検索候補が無くても、回答は返す", () => {
    const only = [steps[1]].map((step) => ({
      ...step,
      content: [{ type: "text", text: '{"value":"回答"}' }],
    }));

    expect(parseGroundedJson(only, schema)).toEqual({
      data: { value: "回答" },
      sources: [],
      suggestions: [],
    });
  });

  it("回答が指定の形でなければ、例外にする", () => {
    const bad = [
      { type: "model_output", content: [{ type: "text", text: '{"x":1}' }] },
    ];
    expect(() => parseGroundedJson(bad, schema)).toThrow();
  });
});
