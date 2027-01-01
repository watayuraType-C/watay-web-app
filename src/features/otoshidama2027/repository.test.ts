/**
 * クリア記録の読み書き(repository.ts)のテスト。実際の PostgreSQL を使うので、ローカルでは Docker のDBを起動しておく。
 * テーブル全体を消すため、手元のDBのお年玉企画の進捗は、テストのたびにリセットされる。
 */
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import {
  getSeatClears,
  recordSeatClears,
  resetSeatClears,
} from "./seat-clears-repository";
import { getClearedSet, recordClear, resetClears } from "./repository";

/** 全員のクリアと、1人ずつの正解を、すべて消す。 */
async function reset() {
  await resetClears();
  await resetSeatClears();
}

beforeEach(reset);
afterAll(async () => {
  await reset();
  await prisma.$disconnect();
});

describe("recordClear", () => {
  it("順番を飛ばした記録と、存在しない番号は、断る", async () => {
    expect(await recordClear(2)).toBe(false);
    expect(await recordClear(9)).toBe(false);
    expect(await getClearedSet()).toEqual(new Set());
  });

  it("順に記録でき、同じ挑戦を何度クリアしても、最初の日時が残る", async () => {
    expect(await recordClear(1)).toBe(true);
    const first = await prisma.otoshidama2027Clear.findUniqueOrThrow({
      where: { challengeNo: 1 },
    });

    await Promise.all([recordClear(1), recordClear(1)]);
    expect(await recordClear(2)).toBe(true);

    const again = await prisma.otoshidama2027Clear.findUniqueOrThrow({
      where: { challengeNo: 1 },
    });
    expect(again.clearedAt).toEqual(first.clearedAt);
    expect(await getClearedSet()).toEqual(new Set([1, 2]));
  });

  it("リセットすると、記録がすべて消える", async () => {
    await recordClear(1);
    await resetClears();
    expect(await getClearedSet()).toEqual(new Set());
  });
});

// 同じクリアの記録を使うので、別のファイルに分けると、同時に動いて消し合ってしまう
describe("recordSeatClears", () => {
  it("3人とも正解して、はじめてクリアになる", async () => {
    await recordSeatClears(1, ["user1"]);
    await recordSeatClears(1, ["user1"]);
    await recordSeatClears(1, ["user3"]);
    expect(await getSeatClears(1)).toEqual(["user1", "user3"]);
    expect((await getClearedSet()).has(1)).toBe(false);
    await recordSeatClears(1, ["user2"]);
    expect((await getClearedSet()).has(1)).toBe(true);
    // 別の挑戦の記録とは、混ざらない
    expect(await getSeatClears(3)).toEqual([]);
  });
});
