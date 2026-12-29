/**
 * RANKITO のDB操作(repository.ts)のテスト。権限・状態の確認、採点の保存、同時操作を確かめる。
 * 実際の PostgreSQL を使うので、ローカルでは Docker のDBを起動しておく。
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import {
  assertCanDraft,
  cancelRound,
  changeAdmin,
  confirmOrder,
  getTableState,
  joinOrCreateTable,
  joinTableById,
  nextGame,
  RankitoError,
  reorderCards,
  revealNext,
  saveHint,
  startRound,
} from "./repository";
import { MAX_MEMBERS } from "./schema";

/** 実行のたびに別のIDと名前にして、他のデータと混ざらないようにする。 */
const run = crypto.randomUUID().slice(0, 8);
const user = (label: string) => `test-rankito-${label}-${run}`;
const tableName = (label: string) => `r-${label}-${run}`;

const admin = user("admin");
const guest = user("guest");
const other = user("other");
const outsider = user("outsider");
const bulkUsers = Array.from({ length: MAX_MEMBERS }, (_, i) =>
  user(`bulk${i}`),
);
const allUsers = [admin, guest, other, outsider, ...bulkUsers];
const players = [admin, guest, other];

const topic = {
  topic: "お題",
  lowLabel: "小さい",
  highLabel: "大きい",
  playerIds: players,
};

/** 非同期の処理が、指定した種類の RankitoError で失敗することを確かめる。 */
async function expectCode(promise: Promise<unknown>, code: string) {
  const error = await promise.then(
    () => null,
    (e: unknown) => e,
  );
  expect(error).toBeInstanceOf(RankitoError);
  expect((error as RankitoError).code).toBe(code);
}

/** admin・guest・other が参加した新しいテーブルを作る。管理者は admin。 */
async function newTable(label: string) {
  const { tableId } = await joinOrCreateTable(admin, tableName(label));
  await joinTableById(guest, tableId);
  await joinTableById(other, tableId);
  return tableId;
}

/** 開始して、全員がたとえを書いたテーブルを作る。 */
async function talkingTable(label: string) {
  const tableId = await newTable(label);
  await startRound(admin, tableId, topic);
  for (const id of players) await saveHint(id, tableId, `たとえ-${id}`);
  return tableId;
}

/** 配られた数字の、小さい順のユーザーID。 */
async function correctOrder(tableId: string) {
  const cards = await prisma.rankitoCard.findMany({
    where: { round: { tableId, status: "OPEN" } },
    orderBy: { number: "asc" },
  });
  return cards.map((card) => card.userId);
}

beforeAll(async () => {
  // データを書き込むテストなので、手元かCIのDB以外では実行しない
  const host = new URL(process.env.DATABASE_URL ?? "").hostname;
  if (host !== "localhost" && host !== "127.0.0.1") {
    throw new Error("テストは、localhost のDBでだけ実行できます");
  }
  await prisma.user.createMany({
    data: allUsers.map((id) => ({ id, name: `名前-${id}` })),
  });
});

afterAll(async () => {
  // 管理者のユーザーは、削除を拒否する設定なので、先にテーブルを消す(回とカードも一緒に消える)
  await prisma.rankitoTable.deleteMany({ where: { name: { endsWith: run } } });
  await prisma.user.deleteMany({ where: { id: { in: allUsers } } });
  await prisma.$disconnect();
});

describe("テーブルへの参加", () => {
  it("無ければ作って管理者になり、あれば参加する。上限を超えたら満員", async () => {
    const { tableId } = await joinOrCreateTable(
      bulkUsers[0],
      tableName("full"),
    );
    // 同時に参加しても、上限を超えない
    const results = await Promise.allSettled(
      [...bulkUsers.slice(1), guest].map((id) =>
        joinOrCreateTable(id, tableName("full")),
      ),
    );
    expect(results.filter((r) => r.status === "rejected")).toHaveLength(1);
    expect(await prisma.rankitoMember.count({ where: { tableId } })).toBe(
      MAX_MEMBERS,
    );
    expect((await getTableState(bulkUsers[0], tableId)).table.adminUserId).toBe(
      bulkUsers[0],
    );
  });

  it("無いテーブルのリンクでは、参加できない(新しく作らない)", async () => {
    await expectCode(joinTableById(guest, crypto.randomUUID()), "NOT_FOUND");
  });
});

describe("1回のゲーム", () => {
  it("開始 → たとえ → 並べ替え → 確定 → めくる → 結果 → 次のゲームへ、と進む", async () => {
    const tableId = await talkingTable("flow");
    const [first, second, third] = await correctOrder(tableId);

    // 1番目と2番目を入れ替えた並びで確定する → 合っているのは、3番目だけ
    await reorderCards(admin, tableId, [third, second, first]);
    expect(
      (await getTableState(guest, tableId)).round?.cards.map((c) => c.userId),
    ).toEqual([third, second, first]);
    await confirmOrder(admin, tableId, [second, first, third]);

    let view = await getTableState(guest, tableId);
    expect(view.table.phase).toBe("REVEALING");
    expect(view.round?.cards.map((c) => c.number)).toEqual([null, null, null]);

    await revealNext(admin, tableId, 0);
    view = await getTableState(guest, tableId);
    expect(view.round?.cards.map((c) => c.number !== null)).toEqual([
      true,
      false,
      false,
    ]);
    await revealNext(admin, tableId, 1);
    await revealNext(admin, tableId, 2);

    view = await getTableState(guest, tableId);
    expect(view.table.phase).toBe("FINISHED");
    expect(
      view.round?.cards.map((c) => [c.result!.correctRank, c.result!.point]),
    ).toEqual([
      [2, 0],
      [1, 0],
      [3, 1],
    ]);
    const totalOf = (id: string) =>
      view.standings!.find((s) => s.userId === id)!.total;
    expect([totalOf(first), totalOf(second), totalOf(third)]).toEqual([
      0, 0, 1,
    ]);

    await nextGame(admin, tableId);
    expect((await getTableState(guest, tableId)).table.phase).toBe("WAITING");

    // 2回目は全部正解にする。合計点は、積み上がる
    await startRound(admin, tableId, topic);
    for (const id of players) await saveHint(id, tableId, "たとえ");
    await confirmOrder(admin, tableId, await correctOrder(tableId));
    for (const count of [0, 1, 2]) await revealNext(admin, tableId, count);
    view = await getTableState(guest, tableId);
    expect(view.round?.seq).toBe(2);
    expect(totalOf(third)).toBe(2);
    expect(totalOf(first)).toBe(1);
  });

  it("選ばれなかったメンバーには配らない。たとえも書けない", async () => {
    const tableId = await newTable("watcher");
    await startRound(admin, tableId, { ...topic, playerIds: [admin, guest] });
    const view = await getTableState(other, tableId);
    expect(view.round?.myNumber).toBeNull();
    expect(view.round?.cards).toHaveLength(2);
    await expectCode(saveHint(other, tableId, "x"), "NOT_PLAYER");
  });

  it("全員がたとえを書くまで、確定できない。中止はできて、点は付かない", async () => {
    const tableId = await newTable("no-hint");
    await startRound(admin, tableId, topic);
    await saveHint(guest, tableId, "たとえ");
    await expectCode(
      confirmOrder(admin, tableId, await correctOrder(tableId)),
      "HINT_MISSING",
    );

    await cancelRound(admin, tableId);
    const view = await getTableState(guest, tableId);
    expect(view.table.phase).toBe("WAITING");
    expect(view.round).toBeNull();
    expect(view.standings?.every((s) => s.total === 0)).toBe(true);
  });

  it("並びは、参加者全員が1回ずつでなければ、拒否する", async () => {
    const tableId = await talkingTable("bad-order");
    await expectCode(
      reorderCards(admin, tableId, [admin, guest]),
      "INVALID_ORDER",
    );
    await expectCode(
      confirmOrder(admin, tableId, [admin, guest, outsider]),
      "INVALID_ORDER",
    );
  });
});

describe("権限と状態の確認", () => {
  it("管理者でない人は、管理者の操作ができない", async () => {
    const tableId = await newTable("not-admin");
    await expectCode(startRound(guest, tableId, topic), "NOT_ADMIN");
    await expectCode(assertCanDraft(guest, tableId), "NOT_ADMIN");
    await startRound(admin, tableId, topic);
    await expectCode(reorderCards(guest, tableId, players), "NOT_ADMIN");
    await expectCode(confirmOrder(guest, tableId, players), "NOT_ADMIN");
    await expectCode(cancelRound(guest, tableId), "NOT_ADMIN");
    await expectCode(revealNext(guest, tableId, 0), "NOT_ADMIN");
    await expectCode(nextGame(guest, tableId), "NOT_ADMIN");
  });

  it("メンバーでない人は、何もできない。遊ぶ人にも選べない", async () => {
    const tableId = await newTable("outsider");
    await expectCode(getTableState(outsider, tableId), "NOT_MEMBER");
    await expectCode(changeAdmin(outsider, tableId, outsider), "NOT_MEMBER");
    await expectCode(
      startRound(admin, tableId, { ...topic, playerIds: [admin, outsider] }),
      "NOT_MEMBER",
    );
    await startRound(admin, tableId, topic);
    await expectCode(saveHint(outsider, tableId, "x"), "NOT_MEMBER");
  });

  it("段階に合わない操作は、拒否する", async () => {
    const tableId = await newTable("state");
    await expectCode(saveHint(guest, tableId, "x"), "INVALID_STATE");
    await expectCode(reorderCards(admin, tableId, players), "INVALID_STATE");
    await expectCode(revealNext(admin, tableId, 0), "INVALID_STATE");
    await expectCode(nextGame(admin, tableId), "INVALID_STATE");

    await startRound(admin, tableId, topic);
    await expectCode(startRound(admin, tableId, topic), "INVALID_STATE");
    await expectCode(assertCanDraft(admin, tableId), "INVALID_STATE");
    for (const id of players) await saveHint(id, tableId, "たとえ");
    await confirmOrder(admin, tableId, players);

    // 確定したあとは、たとえも並びも変えられない
    await expectCode(saveHint(guest, tableId, "x"), "INVALID_STATE");
    await expectCode(reorderCards(admin, tableId, players), "INVALID_STATE");
    await expectCode(cancelRound(admin, tableId), "INVALID_STATE");
  });

  it("管理者は、メンバーなら誰でも、メンバーの誰にでも変更できる", async () => {
    const tableId = await newTable("change-admin");
    await changeAdmin(guest, tableId, guest);
    expect((await getTableState(guest, tableId)).table.adminUserId).toBe(guest);
    await expectCode(changeAdmin(guest, tableId, outsider), "NOT_MEMBER");
  });
});

describe("同時に操作が重なったとき", () => {
  it("「次をめくる」を連打しても、1枚しかめくれない", async () => {
    const tableId = await talkingTable("double-reveal");
    await confirmOrder(admin, tableId, players);
    await Promise.all([
      revealNext(admin, tableId, 0),
      revealNext(admin, tableId, 0),
    ]);
    expect((await getTableState(guest, tableId)).round?.revealedCount).toBe(1);
  });

  it("確定を同時に2回押しても、成功するのは1回だけ", async () => {
    const tableId = await talkingTable("double-confirm");
    const results = await Promise.allSettled([
      confirmOrder(admin, tableId, players),
      confirmOrder(admin, tableId, players),
    ]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
  });
});
