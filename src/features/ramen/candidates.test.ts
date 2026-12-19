/**
 * 候補の絞り込み(candidates.ts)のテスト。地図の API は呼ばない。
 */
import { describe, expect, it } from "vitest";
import { MAX_CANDIDATES, selectCandidates } from "./candidates";

/** テスト用の店。 */
function shop(placeId: string) {
  return {
    placeId,
    name: `店${placeId}`,
    latitude: 35,
    longitude: 139,
    primaryType: "ramen_restaurant",
  };
}

describe("selectCandidates", () => {
  it("範囲外の店と、道がない店を除き、近い順に並べる", () => {
    const result = selectCandidates(
      [shop("a"), shop("b"), shop("c"), shop("d")],
      [900, 301, 1300, null],
      20,
    );

    expect(result.map((c) => c.placeId)).toEqual(["b", "a"]);
    // 301秒は、切り上げて6分
    expect(result.map((c) => c.driveMinutes)).toEqual([6, 15]);
  });

  it("ちょうど上限の時間の店は残す", () => {
    expect(selectCandidates([shop("a")], [1200], 20)).toHaveLength(1);
  });

  it("同じ店は1つにまとめる", () => {
    expect(
      selectCandidates([shop("a"), shop("a")], [600, 600], 20),
    ).toHaveLength(1);
  });

  it("候補の数の上限を超えない", () => {
    const shops = Array.from({ length: MAX_CANDIDATES + 5 }, (_, i) =>
      shop(`p${i}`),
    );
    const seconds = shops.map(() => 60);
    expect(selectCandidates(shops, seconds, 10)).toHaveLength(MAX_CANDIDATES);
  });
});
