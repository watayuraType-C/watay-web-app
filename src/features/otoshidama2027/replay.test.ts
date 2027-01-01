/** 1人用の「もう一度遊ぶ」のルール(replay.ts)のテスト。 */
import { describe, expect, it } from "vitest";
import { COUNTDOWN_MS, GOAL_YEN, RESULT_MS } from "./bear";
import { CHALLENGES } from "./challenges";
import {
  advanceSoloBear,
  canReplay,
  pressSoloBear,
  releaseSoloBear,
  startSoloBear,
} from "./replay";

describe("canReplay", () => {
  const all = CHALLENGES.map(({ no }) => no);

  it("参加者は、全部クリアした後だけ遊べる", () => {
    expect(canReplay(false, new Set())).toBe(false);
    expect(canReplay(false, new Set(all.slice(0, -1)))).toBe(false);
    expect(canReplay(false, new Set(all))).toBe(true);
  });

  it("主催者は、いつでも遊べる", () => {
    expect(canReplay(true, new Set())).toBe(true);
  });
});

describe("1人で遊ぶクマ", () => {
  /** 起きる時刻が真ん中(8秒)になる乱数。 */
  const random = () => 0.5;
  const game = startSoloBear("easy", 0, random);
  const wakeAt = COUNTDOWN_MS + game.round.wakeMs;

  it("始まる前は押せず、起きる前に離すと持ち帰れる。1回の回に1度だけ", () => {
    expect(pressSoloBear(game, COUNTDOWN_MS - 1)).toBe(game);
    const held = pressSoloBear(game, COUNTDOWN_MS);
    const done = releaseSoloBear(held, COUNTDOWN_MS + 4000);
    expect(done.total).toBe(800);
    expect(done.result).toEqual({ amount: 800, caught: false });
    expect(pressSoloBear(done, COUNTDOWN_MS + 5000)).toBe(done);
  });

  it("押したまま起きると、それまでの全額を失う", () => {
    const held = pressSoloBear({ ...game, total: 5000 }, COUNTDOWN_MS);
    const caught = advanceSoloBear(held, wakeAt, random);
    expect(caught.total).toBe(0);
    expect(caught.result?.caught).toBe(true);
    // 捕まった後に指を離しても、結果は変わらない
    expect(releaseSoloBear(caught, wakeAt + 500)).toBe(caught);
  });

  it("結果を見せた後、合計を持ち越して次の回が始まる", () => {
    const before = { ...game, total: 800 };
    expect(advanceSoloBear(before, wakeAt + RESULT_MS - 1, random)).toBe(
      before,
    );
    const next = advanceSoloBear(before, wakeAt + RESULT_MS, random);
    expect(next.round.id).toBe(2);
    expect(next.total).toBe(800);
    expect(next.round.level).toBe("easy");
  });

  it("目標に届いたら、次の回は始まらない", () => {
    const won = { ...game, total: GOAL_YEN };
    expect(advanceSoloBear(won, wakeAt + 60_000, random)).toBe(won);
  });
});
