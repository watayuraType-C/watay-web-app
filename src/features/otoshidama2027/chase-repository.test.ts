/**
 * 挑戦5の状態の読み書き(chase-repository.ts)のテスト。実際の PostgreSQL を使う。
 * テーブル全体を消すため、手元のDBの挑戦5の状態は、テストのたびにリセットされる。
 */
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import { isRunCleared } from "./chase";
import {
  endRunner,
  forceRunner,
  getChaseState,
  resetChase,
  startChase,
} from "./chase-repository";

beforeEach(resetChase);
afterAll(async () => {
  await resetChase();
  await prisma.$disconnect();
});

describe("追跡", () => {
  it("最初の記録だけを残し、クリア扱いを含めて全員成功でクリア", async () => {
    await startChase("normal");
    const { runId } = (await getChaseState()).run!;
    await endRunner("user1", runId, 25_000, true);
    await endRunner("user2", runId, 25_000, true);
    await endRunner("user3", runId, 5000, false);
    // アウトのあとで、ゴールに書き換えることはできない
    await endRunner("user3", runId, 25_000, true);
    expect(isRunCleared((await getChaseState()).runners)).toBe(false);

    await forceRunner("user3");
    expect(isRunCleared((await getChaseState()).runners)).toBe(true);
  });

  it("やり直すと、前の回の記録は受け付けない", async () => {
    await startChase("normal");
    const { runId } = (await getChaseState()).run!;
    await startChase("hard");
    await endRunner("user1", runId, 100, false);
    const state = await getChaseState();
    expect(state.run?.level).toBe("hard");
    expect(state.runners[0].endedMs).toBeNull();
  });
});
