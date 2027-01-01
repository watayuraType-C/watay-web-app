/** 挑戦6のルール(chase.ts)のテスト。 */
import { describe, expect, it } from "vitest";
import {
  addJump,
  CHASE_MS,
  heightAt,
  isHit,
  isRunCleared,
  JUMP_MS,
  type Level,
  LEVELS,
  makeCourse,
  passedCount,
  runnerStatus,
  travelled,
} from "./chase";

/**
 * 走り始めからの長さが `at` の場所に着く時刻。速くなっていくので、範囲を半分ずつ狭めて探す。
 * 1ミリ秒ずつ調べると、CIの機械ではテストが時間切れになる。
 */
function arrivalMs(level: Level, at: number): number {
  let low = 0;
  let high: number = CHASE_MS;
  while (high - low > 1) {
    const middle = Math.floor((low + high) / 2);
    if (travelled(level, middle) < at) low = middle;
    else high = middle;
  }
  return high;
}

/** 障害物の手前で跳び続けて、走り切れるかを調べる。 */
function canClear(runId: string, level: Level): boolean {
  const course = makeCourse(runId, level);
  let jumps: number[] = [];
  let next = 0;
  for (let ms = 0; ms < CHASE_MS; ms += 10) {
    const obstacle = course[next];
    // ジャンプの頂点が障害物に重なるように、少し前の時刻で跳ぶ(速さが変わっても同じ)
    if (obstacle && obstacle.at <= travelled(level, ms + JUMP_MS / 2)) {
      jumps = addJump(jumps, ms);
      next += 1;
    }
    if (isHit(level, course, jumps, ms)) return false;
  }
  return true;
}

describe("コース", () => {
  it("同じ回のIDなら、同じ並びになる", () => {
    expect(makeCourse("abc", "normal")).toEqual(makeCourse("abc", "normal"));
    expect(makeCourse("abc", "normal")).not.toEqual(
      makeCourse("abd", "normal"),
    );
  });

  it("どの難易度も、跳べば走り切れる", () => {
    for (const level of Object.keys(LEVELS) as Level[]) {
      for (let i = 0; i < 50; i++) {
        expect(canClear(`run-${i}`, level)).toBe(true);
      }
    }
  });

  it("障害物の数は、難易度ごとにいつも同じで、跳び直せる間隔が空く", () => {
    for (const level of Object.keys(LEVELS) as Level[]) {
      for (let i = 0; i < 50; i++) {
        const course = makeCourse(`run-${i}`, level);
        expect(course).toHaveLength(LEVELS[level].obstacles);
        for (const [n, { at }] of course.slice(1).entries()) {
          expect(
            arrivalMs(level, at) - arrivalMs(level, course[n].at),
          ).toBeGreaterThan(JUMP_MS);
        }
      }
    }
  });

  it("跳ばないと、ぶつかる", () => {
    const course = makeCourse("abc", "normal");
    let hit = false;
    for (let ms = 0; ms < 5000; ms += 10) {
      hit ||= isHit("normal", course, [], ms);
    }
    expect(hit).toBe(true);
  });
});

describe("跳び越えた数", () => {
  it("最初は0で、走り切ると全部になる", () => {
    const course = makeCourse("abc", "oni");
    expect(passedCount("oni", course, 0)).toBe(0);
    expect(passedCount("oni", course, CHASE_MS)).toBe(course.length);
  });
});

describe("ジャンプ", () => {
  it("空中で押しても二段ジャンプはせず、着地直前なら予約する", () => {
    expect(addJump([1000], 1100)).toEqual([1000]);
    expect(addJump([1000], 1500)).toEqual([1000, 1000 + JUMP_MS]);
    expect(addJump([1000], 2000)).toEqual([1000, 2000]);
  });

  it("高さは、真ん中で頂点になる", () => {
    expect(heightAt([0], JUMP_MS / 2)).toBe(1);
    expect(heightAt([0], JUMP_MS)).toBe(0);
  });
});

describe("成功の判定", () => {
  const runner = { endedMs: null, finished: false, forced: false };

  it("状況を決める", () => {
    expect(runnerStatus(runner)).toBe("running");
    expect(runnerStatus({ ...runner, endedMs: 100 })).toBe("failed");
    expect(runnerStatus({ ...runner, endedMs: 100, forced: true })).toBe(
      "success",
    );
  });

  it("3人全員の成功でクリア", () => {
    const done = { ...runner, seat: "user1", finished: true };
    expect(isRunCleared([done, done, done])).toBe(true);
    expect(isRunCleared([done, done, { ...done, finished: false }])).toBe(
      false,
    );
  });
});
