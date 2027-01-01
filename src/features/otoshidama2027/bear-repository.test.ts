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
      { seat: "user1", amount: null, caught: false },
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

  /** 今の回を、次の回を始められる状態にする(待たずに試すため)。 */
  async function finishRound() {
    await prisma.otoshidama2027BearRound.updateMany({
      data: { startAt: new Date(Date.now() - 60_000) },
    });
  }

  /** 次の回で、1人が `releaseMs` まで押す。 */
  async function play(seat: "user1" | "user2", releaseMs: number) {
    const { round } = await getBearState();
    await beginHold(seat, round!.id);
    await endHold(seat, round!.id, 0, releaseMs);
  }

  it("捕まると、前の回と、同じ回の仲間の分も含めて0円になり、次の回から貯め直せる", async () => {
    await startBearRound();
    await play("user1", 3000);
    await finishRound();
    await startBearRound();
    await play("user2", 3000);
    expect((await getBearState()).total).toBe(800);
    await play("user1", 20_000);
    expect((await getBearState()).total).toBe(0);
    await finishRound();
    await startBearRound();
    await play("user1", 3000);
    expect((await getBearState()).total).toBe(400);
  });

  it("短く押して0円だったときは、捕まったことにしない", async () => {
    await startBearRound();
    await play("user1", 3000);
    await play("user2", 500);
    const state = await getBearState();
    expect(state.total).toBe(400);
    expect(state.takes.some(({ caught }) => caught)).toBe(false);
  });

  it("目標に届いた後は、捕まっても奪われず、次の回も始まらない", async () => {
    await startBearRound();
    const { round } = await getBearState();
    await beginHold("user1", round!.id);
    await prisma.otoshidama2027BearTake.create({
      data: { roundId: round!.id, seat: "user2", amount: GOAL_YEN },
    });
    await endHold("user1", round!.id, 0, 20_000);
    await finishRound();
    await startBearRound();
    const state = await getBearState();
    expect(state.total).toBe(GOAL_YEN);
    expect(state.round?.id).toBe(round!.id);
  });

  it("同時に何度呼ばれても、次の回は1つしか増えない", async () => {
    await Promise.all([1, 2, 3, 4].map(startBearRound));
    expect(await prisma.otoshidama2027BearRound.count()).toBe(1);
  });
});
