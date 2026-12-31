/**
 * 挑戦5の状態の読み書き(chase-repository.ts)のテスト。実際の PostgreSQL を使う。
 * テーブル全体を消すため、手元のDBの挑戦5の状態は、テストのたびにリセットされる。
 */
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import {
  getChaseState,
  resetChase,
  setScore,
  startChase,
  throwNet,
} from "./chase-repository";

beforeEach(resetChase);
afterAll(async () => {
  await resetChase();
  await prisma.$disconnect();
});

describe("追跡", () => {
  it("追いついてから、3人の網がそろうと捕まえる", async () => {
    await startChase();
    const { runId } = (await getChaseState()).run!;
    // 追いつく前の網は、数えない
    expect(await throwNet("user1", runId, 1000)).toBe(false);
    expect((await getChaseState()).seats[0].netAt).toBeNull();

    await setScore("user1", runId, 999);
    await setScore("user2", runId, 15);
    await setScore("user3", runId, 15);
    expect((await getChaseState()).seats[0].score).toBe(200);

    expect(await throwNet("user1", runId, 1000)).toBe(false);
    expect(await throwNet("user2", runId, 1200)).toBe(false);
    expect(await throwNet("user3", runId, 1400)).toBe(true);
    expect((await getChaseState()).run?.captured).toBe(true);
  });

  it("やり直すと、前の回の記録は受け付けない", async () => {
    await startChase();
    const { runId } = (await getChaseState()).run!;
    await startChase();
    await setScore("user1", runId, 50);
    expect((await getChaseState()).seats[0].score).toBe(0);
  });
});
