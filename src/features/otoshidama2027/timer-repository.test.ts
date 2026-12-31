/**
 * 挑戦4の状態の読み書き(timer-repository.ts)のテスト。実際の PostgreSQL を使う。
 * テーブル全体を消すため、手元のDBの挑戦4の状態は、テストのたびにリセットされる。
 */
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import {
  deleteRound,
  getRound,
  setDifficulty,
  startNewRound,
  startSeat,
  stopSeat,
} from "./timer-repository";

/** 回と設定を消して、最初の状態にする。 */
async function reset() {
  await deleteRound();
  await prisma.otoshidama2027TimerSetting.deleteMany();
}

beforeEach(reset);
afterAll(async () => {
  await reset();
  await prisma.$disconnect();
});

describe("挑戦4の回", () => {
  it("3席分を1回だけ作り、秒数は7〜20秒にする", async () => {
    const [first, second] = await Promise.all([getRound(), getRound()]);
    expect(second.map((s) => s.roundId)).toEqual(first.map((s) => s.roundId));
    expect(first.map((s) => s.seat)).toEqual(["user1", "user2", "user3"]);
    for (const { targetSec, toleranceMs } of first) {
      expect(targetSec).toBeGreaterThanOrEqual(7);
      expect(targetSec).toBeLessThanOrEqual(20);
      expect(toleranceMs).toBe(50);
    }
  });

  it("スタートとストップは、1回だけ記録する", async () => {
    const [{ roundId }] = await getRound();
    // スタート前のストップは、記録しない
    await stopSeat("user1", roundId, 1000);
    expect((await getRound())[0].stoppedMs).toBeNull();

    expect(await startSeat("user1", roundId)).toBe(true);
    expect(await startSeat("user1", roundId)).toBe(false);
    await stopSeat("user1", roundId, 10000);
    await stopSeat("user1", roundId, 12000);
    expect((await getRound())[0].stoppedMs).toBe(10000);
  });

  it("難易度は次の回から効き、前の回の記録は受け付けない", async () => {
    const [{ roundId }] = await getRound();
    await setDifficulty("low");
    expect((await getRound())[0].toleranceMs).toBe(50);

    await startNewRound();
    expect((await getRound())[0].toleranceMs).toBe(1000);
    expect(await startSeat("user1", roundId)).toBe(false);
  });
});
