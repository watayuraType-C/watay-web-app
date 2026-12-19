/**
 * 検索の出発地と所要時間の検査(search-area.ts)のテスト。
 */
import { describe, expect, it } from "vitest";
import {
  describeOrigin,
  driveMinutesSchema,
  originSchema,
  searchCells,
} from "./search-area";

describe("driveMinutesSchema", () => {
  it("選択肢の値だけを通す", () => {
    expect(driveMinutesSchema.safeParse(30).success).toBe(true);
    expect(driveMinutesSchema.safeParse(25).success).toBe(false);
    expect(driveMinutesSchema.safeParse("30").success).toBe(false);
  });
});

describe("originSchema", () => {
  it("緯度・経度の範囲を超える値を断る", () => {
    const base = { label: "渋谷駅", latitude: 35.6, longitude: 139.7 };
    expect(originSchema.safeParse(base).success).toBe(true);
    expect(originSchema.safeParse({ ...base, latitude: 91 }).success).toBe(
      false,
    );
    expect(originSchema.safeParse({ ...base, longitude: 181 }).success).toBe(
      false,
    );
    expect(originSchema.safeParse({ ...base, label: " " }).success).toBe(false);
  });
});

describe("describeOrigin", () => {
  it("地名は、そのまま返す", () => {
    expect(
      describeOrigin({
        label: "渋谷駅",
        latitude: 35.658,
        longitude: 139.7016,
      }),
    ).toBe("渋谷駅");
  });

  it("現在地は、座標を丸めて添える", () => {
    expect(
      describeOrigin({
        label: "現在地",
        latitude: 35.65812345,
        longitude: 139.70167,
      }),
    ).toBe("現在地(緯度35.658、経度139.702付近)");
  });
});

describe("searchCells", () => {
  const origin = { latitude: 35.0, longitude: 139.0 };

  it("所要時間が長いほど、区画を増やす", () => {
    expect(searchCells(origin, 10)).toHaveLength(1);
    expect(searchCells(origin, 20)).toHaveLength(1);
    expect(searchCells(origin, 30)).toHaveLength(4);
    expect(searchCells(origin, 45)).toHaveLength(9);
  });

  it("区画を合わせると、出発地を中心にした範囲になる", () => {
    const cells = searchCells(origin, 20);
    const [cell] = cells;
    expect((cell.low.latitude + cell.high.latitude) / 2).toBeCloseTo(35.0);
    // 20分 × 0.4km = 8km。緯度1度が約111kmなので、中心から約0.072度
    expect(cell.high.latitude - 35.0).toBeCloseTo(8 / 111, 5);
    // 経度は緯度が高いほど縮むので、緯度の幅より広くなる
    expect(cell.high.longitude - 139.0).toBeGreaterThan(8 / 111);
  });
});
