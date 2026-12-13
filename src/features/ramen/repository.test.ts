/**
 * 記録の読み書き(repository.ts)のテスト。特に、他人の記録に触れないことを確かめる。
 * 実際の PostgreSQL を使うので、ローカルでは Docker のDBを起動しておく。
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import {
  countLogs,
  createLog,
  deleteLog,
  getLog,
  listAllLogs,
  listLogs,
  PAGE_SIZE,
  updateLog,
} from "./repository";
import type { LogCreate } from "./schema";

/** テスト用の記録の内容。 */
const sample: LogCreate = {
  placeId: "test-place",
  dishName: "味噌ラーメン",
  rating: 4,
  comment: "濃いめでおいしい",
  taste: {
    ramenType: "味噌",
    richness: 4,
    saltiness: null,
    oiliness: null,
    noodleThickness: null,
    likedPoints: ["濃いスープ"],
    dislikedPoints: null,
  },
};

/** このテストで作るユーザー。実行のたびに別のIDにして、他のデータと混ざらないようにする。 */
const userA = `test-a-${crypto.randomUUID()}`;
const userB = `test-b-${crypto.randomUUID()}`;

beforeAll(async () => {
  // データを書き込むテストなので、手元かCIのDB以外では実行しない
  const host = new URL(process.env.DATABASE_URL ?? "").hostname;
  if (host !== "localhost" && host !== "127.0.0.1") {
    throw new Error("テストは、localhost のDBでだけ実行できます");
  }
  await prisma.user.createMany({ data: [{ id: userA }, { id: userB }] });
});

afterAll(async () => {
  // 記録は、ユーザーと一緒に削除される
  await prisma.user.deleteMany({ where: { id: { in: [userA, userB] } } });
  await prisma.$disconnect();
});

describe("ユーザー分離", () => {
  it("Aの記録は、Bの一覧・検索用の全件・1件取得に現れない", async () => {
    const log = await createLog(userA, sample);

    expect((await listLogs(userA)).map((row) => row.id)).toContain(log.id);
    expect(await listLogs(userB)).toEqual([]);
    expect(await listAllLogs(userB)).toEqual([]);
    expect(await countLogs(userB)).toBe(0);
    expect(await getLog(userB, log.id)).toBeNull();
  });

  it("Bは、Aの記録を修正も削除もできない", async () => {
    const log = await createLog(userA, sample);

    expect(await updateLog(userB, log.id, { ...sample, rating: 1 })).toBe(false);
    expect(await deleteLog(userB, log.id)).toBe(false);
    expect((await getLog(userA, log.id))?.rating).toBe(4);
  });

  it("入力に userId が混ざっていても、持ち主は変わらない", async () => {
    const input = { ...sample, userId: userB };
    const log = await createLog(userA, input);

    expect(log.userId).toBe(userA);
    await updateLog(userA, log.id, input);
    expect((await getLog(userA, log.id))?.userId).toBe(userA);
  });

  it("IDが空や undefined のときは、条件なしにせず、エラーにする", async () => {
    const missing = undefined as unknown as string;

    await expect(listLogs(missing)).rejects.toThrow("userId is required");
    await expect(listAllLogs("")).rejects.toThrow("userId is required");
    await expect(deleteLog(userA, missing)).rejects.toThrow("id is required");
  });
});

describe("登録・修正・削除", () => {
  it("自分の記録は、修正と削除ができる", async () => {
    const log = await createLog(userA, sample);

    expect(await updateLog(userA, log.id, { ...sample, rating: 5 })).toBe(true);
    expect((await getLog(userA, log.id))?.rating).toBe(5);
    expect(await deleteLog(userA, log.id)).toBe(true);
    expect(await getLog(userA, log.id)).toBeNull();
  });

  it("星が範囲外の記録は、登録できない", async () => {
    await expect(createLog(userA, { ...sample, rating: 6 })).rejects.toThrow();
  });

  it("一覧は、1ページの件数ずつ返す", async () => {
    await prisma.ramenLog.deleteMany({ where: { userId: userA } });
    for (let i = 0; i <= PAGE_SIZE; i++) {
      await createLog(userA, sample);
    }

    expect(await listLogs(userA, 1)).toHaveLength(PAGE_SIZE);
    expect(await listLogs(userA, 2)).toHaveLength(1);
  });
});
