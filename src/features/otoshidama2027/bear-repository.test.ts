/**
 * 挑戦2の状態の読み書き(bear-repository.ts)のテスト。実際の PostgreSQL を使う。
 * テーブル全体を消すため、手元のDBの挑戦2の状態は、テストのたびにリセットされる。
 */
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import { GOAL_YEN, isRoundOver } from "./bear";
import {
  beginHold,
  endHold,
  fillBearGoal,
  getBearState,
  resetBear,
  startBearRound,
} from "./bear-repository";

beforeEach(resetBear);
afterAll(async () => {
  await resetBear();
  await prisma.$disconnect();
});

describe("挑戦2の回", () => {
  it("回が終わるまで、次の回は作らない", async () => {
    await startBearRound();
    const first = (await getBearState()).round;
    await startBearRound();
    expect((await getBearState()).round?.id).toBe(first?.id);
  });

  it("持ち帰った金額は、1回だけ記録して合計する", async () => {
    await startBearRound();
    const id = (await getBearState()).round!.id;
    await beginHold("user1", id);
    expect((await getBearState()).takes).toEqual([
      { seat: "user1", amount: null },
    ]);
    // 起きる時刻は4秒以上なので、3秒で離せば必ず持ち帰れる
    await endHold("user1", id, 0, 3000);
    await endHold("user1", id, 0, 3900);
    expect((await getBearState()).total).toBe(400);
  });

  it("クリア扱いにすると、途中の金額からでも、ちょうど目標になる", async () => {
    await startBearRound();
    const { round } = await getBearState();
    await endHold("user1", round!.id, 0, 3000);
    await fillBearGoal();
    await fillBearGoal();
    const state = await getBearState();
    expect(state.total).toBe(GOAL_YEN);
    expect(isRoundOver(state.round, state.serverNow)).toBe(true);
  });
});
