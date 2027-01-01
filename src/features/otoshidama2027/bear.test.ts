/** 挑戦2のルールを確かめるテスト。 */
import { describe, expect, it } from "vitest";
import {
  amountFor,
  isRoundOver,
  makeSchedule,
  phaseAt,
  takeAmount,
} from "./bear";

const round = { id: 1, startAt: 1000, wakeMs: 5000, peeksMs: [2000] };

describe("金額", () => {
  it("長く押すほど速く増え、100円単位にする", () => {
    expect([0, 1000, 4000, 8000].map(amountFor)).toEqual([0, 0, 800, 3200]);
  });

  it("起きる前に離さなければ 0。開始前の分は数えない", () => {
    expect(takeAmount(0, 4000, 5000)).toBe(800);
    expect(takeAmount(-3000, 4000, 5000)).toBe(800);
    expect(takeAmount(0, 5000, 5000)).toBe(0);
  });
});

describe("クマの様子", () => {
  it("時刻で切り替わる", () => {
    expect(
      [500, 1500, 3100, 3800, 6000].map((now) => phaseAt(round, now)),
    ).toEqual(["countdown", "sleeping", "peeking", "sleeping", "awake"]);
  });

  it("起きて少し経つまで、次の回は始められない", () => {
    expect(isRoundOver(round, 8500)).toBe(false);
    expect(isRoundOver(round, 9000)).toBe(true);
    expect(isRoundOver(null, 0)).toBe(true);
  });
});

describe("makeSchedule", () => {
  it("乱数が端の値でも、予定が範囲に収まる", () => {
    for (const value of [0, 0.999999]) {
      const { wakeMs, peeksMs } = makeSchedule(() => value);
      expect(wakeMs).toBeGreaterThanOrEqual(4000);
      expect(wakeMs).toBeLessThanOrEqual(12000);
      for (const at of peeksMs) {
        expect(at).toBeGreaterThan(0);
        expect(at).toBeLessThan(wakeMs);
      }
    }
  });
});
