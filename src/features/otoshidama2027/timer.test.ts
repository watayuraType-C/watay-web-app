/** 挑戦4の判定のルールを確かめるテスト。 */
import { describe, expect, it } from "vitest";
import {
  isRoundCleared,
  roundToCentiseconds,
  seatStatus,
  SEATS,
  type SeatState,
} from "./timer";

/** 10秒を狙う、誤差0.05秒の席。 */
const base: SeatState = {
  seat: "user1",
  roundId: "r",
  targetSec: 10,
  toleranceMs: 50,
  startedAt: new Date(),
  stoppedMs: null,
  forced: false,
};

describe("seatStatus", () => {
  it("誤差の範囲は、境目を含めて成功にする", () => {
    for (const stoppedMs of [9950, 10000, 10050]) {
      expect(seatStatus({ ...base, stoppedMs })).toBe("success");
    }
    for (const stoppedMs of [0, 9940, 10060]) {
      expect(seatStatus({ ...base, stoppedMs })).toBe("failed");
    }
  });

  it("未スタートと挑戦中を区別する", () => {
    expect(seatStatus({ ...base, startedAt: null })).toBe("waiting");
    expect(seatStatus(base)).toBe("running");
  });

  it("主催者が成功にした席は、成功にする", () => {
    expect(seatStatus({ ...base, stoppedMs: 0, forced: true })).toBe("success");
  });
});

describe("isRoundCleared", () => {
  it("3人全員が成功したときだけ、クリアにする", () => {
    const all = SEATS.map((seat) => ({ ...base, seat, stoppedMs: 10000 }));
    expect(isRoundCleared(all)).toBe(true);
    expect(isRoundCleared(all.slice(0, 2))).toBe(false);
    expect(isRoundCleared([...all.slice(0, 2), base])).toBe(false);
  });
});

describe("roundToCentiseconds", () => {
  it("表示する桁に丸める", () => {
    expect(roundToCentiseconds(10054.9)).toBe(10050);
    expect(roundToCentiseconds(10055)).toBe(10060);
  });
});
