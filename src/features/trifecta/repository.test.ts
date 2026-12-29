/**
 * trifecta のDB操作(repository.ts)のテスト。権限・状態の確認、採点の保存、同時操作を確かめる。
 * 実際の PostgreSQL を使うので、ローカルでは Docker のDBを起動しておく。
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import {
  announceResult,
  cancelRound,
  changeAdmin,
  closeRound,
  getTableState,
  assertCanDraft,
  joinOrCreateTable,
  joinTableById,
  LAST_SEEN_UPDATE_MS,
  nextGame,
  openPicks,
  startRound,
  submitPicks,
  TrifectaError,
} from "./repository";
import { MAX_MEMBERS } from "./schema";

/** 実行のたびに別のIDと名前にして、他のデータと混ざらないようにする。 */
const run = crypto.randomUUID().slice(0, 8);
const user = (label: string) => `test-${label}-${run}`;
const tableName = (label: string) => `t-${label}-${run}`;

const admin = user("admin");
const owner = user("owner");
const guest = user("guest");
const outsider = user("outsider");
const bulkUsers = Array.from({ length: MAX_MEMBERS }, (_, i) =>
  user(`bulk${i}`),
);
const allUsers = [admin, owner, guest, outsider, ...bulkUsers];

const OPTIONS = ["a", "b", "c", "d", "e", "f", "g"];
const question = (ownerUserId: string) => ({
  question: "質問",
  options: OPTIONS,
  ownerUserId,
});

/**
 * 上位の選択肢を指定して、7つ全部の並べ替えを作る(残りは、番号の小さい順に後ろへ並べる)。
 * 回答は7つの並べ替えで、採点に使うのは、先頭の3つだけ。
 */
const order = (...top: number[]) => [
  ...top,
  ...[0, 1, 2, 3, 4, 5, 6].filter((n) => !top.includes(n)),
];

/** 非同期の処理が、指定した種類の TrifectaError で失敗することを確かめる。 */
async function expectCode(promise: Promise<unknown>, code: string) {
  const error = await promise.then(
    () => null,
    (e: unknown) => e,
  );
  expect(error).toBeInstanceOf(TrifectaError);
  expect((error as TrifectaError).code).toBe(code);
}

/** admin・owner・guest が参加した新しいテーブルを作り、IDを返す。管理者は admin。 */
async function newTable(label: string) {
  const { tableId } = await joinOrCreateTable(admin, tableName(label));
  await joinOrCreateTable(owner, tableName(label));
  await joinOrCreateTable(guest, tableName(label));
  return tableId;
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
  // 管理者・オーナーのユーザーは、削除を拒否する設定なので、先にテーブルを消す(回・回答も一緒に消える)
  await prisma.trifectaTable.deleteMany({ where: { name: { endsWith: run } } });
  await prisma.user.deleteMany({ where: { id: { in: allUsers } } });
  await prisma.$disconnect();
});

describe("テーブルへの参加", () => {
  it("無ければ作って、作った人が管理者になる。あれば参加する。全角・半角の違いは同じ名前", async () => {
    const first = await joinOrCreateTable(admin, `Ａ-join-${run}`);
    expect(first.created).toBe(true);
    const table = await prisma.trifectaTable.findUniqueOrThrow({
      where: { id: first.tableId },
    });
    expect(table.adminUserId).toBe(admin);
    expect(table.phase).toBe("WAITING");

    const second = await joinOrCreateTable(guest, ` A-join-${run} `);
    expect(second).toEqual({ tableId: first.tableId, created: false });
    expect(
      await prisma.trifectaMember.count({ where: { tableId: first.tableId } }),
    ).toBe(2);

    // もう一度入っても、増えない
    await joinOrCreateTable(guest, `A-join-${run}`);
    expect(
      await prisma.trifectaMember.count({ where: { tableId: first.tableId } }),
    ).toBe(2);
  });

  it("同時に同じ名前で作っても、テーブルは1つで、全員がメンバーになる", async () => {
    const name = tableName("race");
    const results = await Promise.all(
      [admin, owner, guest].map((u) => joinOrCreateTable(u, name)),
    );
    expect(new Set(results.map((r) => r.tableId)).size).toBe(1);
    expect(
      await prisma.trifectaMember.count({
        where: { tableId: results[0].tableId },
      }),
    ).toBe(3);
  });

  it("30人で満員になり、31人目は入れない。すでにメンバーの人は入れる", async () => {
    const name = tableName("full");
    // 先頭の人が作り、残り29人が入る → 30人
    const { tableId } = await joinOrCreateTable(bulkUsers[0], name);
    for (const u of bulkUsers.slice(1)) await joinOrCreateTable(u, name);
    expect(await prisma.trifectaMember.count({ where: { tableId } })).toBe(
      MAX_MEMBERS,
    );

    await expectCode(joinOrCreateTable(outsider, name), "TABLE_FULL");
    await expect(joinOrCreateTable(bulkUsers[5], name)).resolves.toMatchObject({
      tableId,
    });
  });

  it("同時に参加が重なっても、上限を超えない", async () => {
    const name = tableName("fullrace");
    const { tableId } = await joinOrCreateTable(bulkUsers[0], name);
    // 29人を直接入れて、あと1人の状態にする
    await prisma.trifectaMember.createMany({
      data: bulkUsers
        .slice(1, MAX_MEMBERS - 1)
        .map((userId) => ({ tableId, userId })),
    });
    const results = await Promise.allSettled([
      joinOrCreateTable(outsider, name),
      joinOrCreateTable(bulkUsers[MAX_MEMBERS - 1], name),
    ]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(await prisma.trifectaMember.count({ where: { tableId } })).toBe(
      MAX_MEMBERS,
    );
  });
});

describe("参加リンク(テーブルのIDで参加)", () => {
  it("メンバーになれる。もう一度開いても、増えない", async () => {
    const { tableId } = await joinOrCreateTable(admin, tableName("link"));
    await expect(joinTableById(guest, tableId)).resolves.toEqual({ tableId });
    await joinTableById(guest, tableId);
    expect(await prisma.trifectaMember.count({ where: { tableId } })).toBe(2);
  });

  it("存在しないIDでは、テーブルを作らず、見つからないエラーになる", async () => {
    const before = await prisma.trifectaTable.count();
    await expectCode(
      joinTableById(guest, "00000000-0000-4000-8000-000000000000"),
      "NOT_FOUND",
    );
    expect(await prisma.trifectaTable.count()).toBe(before);
  });

  it("満員なら入れない。すでにメンバーの人は、開き直せる", async () => {
    const name = tableName("linkfull");
    const { tableId } = await joinOrCreateTable(bulkUsers[0], name);
    for (const u of bulkUsers.slice(1)) await joinTableById(u, tableId);
    expect(await prisma.trifectaMember.count({ where: { tableId } })).toBe(
      MAX_MEMBERS,
    );
    await expectCode(joinTableById(outsider, tableId), "TABLE_FULL");
    await expect(joinTableById(bulkUsers[3], tableId)).resolves.toEqual({
      tableId,
    });
  });
});

describe("AIの下書きを頼めるか(assertCanDraft)", () => {
  it("出題待ちのテーブルの管理者だけが、頼める", async () => {
    const { tableId } = await joinOrCreateTable(admin, tableName("draft"));
    await joinOrCreateTable(guest, tableName("draft"));
    await expect(assertCanDraft(admin, tableId)).resolves.toBeUndefined();
    await expectCode(assertCanDraft(guest, tableId), "NOT_ADMIN");
    await expectCode(assertCanDraft(outsider, tableId), "NOT_MEMBER");
  });

  it("出題中は、頼めない", async () => {
    const tableId = await newTable("draft-busy");
    await startRound(admin, tableId, {
      question: "Q",
      options: ["a", "b", "c", "d", "e", "f", "g"],
      ownerUserId: owner,
      theme: "sky",
    });
    await expectCode(assertCanDraft(admin, tableId), "INVALID_STATE");
  });
});

describe("メンバー以外・管理者以外の拒否", () => {
  it("メンバーでない人は、状態も回答も取れない", async () => {
    const tableId = await newTable("outsider");
    await expectCode(getTableState(outsider, tableId), "NOT_MEMBER");
    await startRound(admin, tableId, question(owner));
    await expectCode(
      submitPicks(outsider, tableId, order(0, 1, 2)),
      "NOT_MEMBER",
    );
    await expectCode(changeAdmin(outsider, tableId, outsider), "NOT_MEMBER");
  });

  it("管理者でない人は、出題・締め切り・中止・次のゲームへができない", async () => {
    const tableId = await newTable("notadmin");
    await expectCode(startRound(guest, tableId, question(owner)), "NOT_ADMIN");
    await startRound(admin, tableId, question(owner));
    await expectCode(closeRound(guest, tableId), "NOT_ADMIN");
    await expectCode(cancelRound(guest, tableId), "NOT_ADMIN");
    await expectCode(nextGame(guest, tableId), "NOT_ADMIN");
  });

  it("オーナーは、そのテーブルのメンバーから選ぶ", async () => {
    const tableId = await newTable("ownercheck");
    await expectCode(
      startRound(admin, tableId, question(outsider)),
      "NOT_MEMBER",
    );
  });
});

describe("1回のゲーム", () => {
  it("出題 → 回答 → 締め切り → 採点の保存 → 次のゲームへ、と進む", async () => {
    const tableId = await newTable("flow");
    await startRound(admin, tableId, question(owner));
    expect((await getTableState(guest, tableId)).table.phase).toBe("ANSWERING");

    // 回答は、締め切りまで何度でも変更できる
    await submitPicks(owner, tableId, order(0, 1, 2));
    await submitPicks(guest, tableId, order(3, 4, 5));
    await submitPicks(guest, tableId, order(0, 1, 3));

    await closeRound(admin, tableId);
    await announceResult(admin, tableId);

    const view = await getTableState(guest, tableId);
    expect(view.table.phase).toBe("REVEALED");
    expect(view.round?.ownerPicks).toEqual(order(0, 1, 2));
    const rows = Object.fromEntries(
      view.round!.results!.map((r) => [r.userId, r]),
    );
    expect(rows[guest]).toMatchObject({
      kind: "SCORED",
      hitType: "NIRENTAN",
      points: 3,
      newTotal: 3,
    });
    expect(rows[owner]).toMatchObject({ kind: "OWNER", points: null });
    // admin は回答しなかった → 未回答(0点)
    expect(rows[admin]).toMatchObject({ kind: "UNANSWERED", points: 0 });

    await nextGame(admin, tableId);
    const waiting = await getTableState(guest, tableId);
    expect(waiting.table.phase).toBe("WAITING");
    expect(waiting.round).toBeNull();
    expect(waiting.standings?.find((s) => s.userId === guest)?.total).toBe(3);
  });

  it("2回目のゲームでは、合計が積み上がり、「これまでの合計」に前の回が入る", async () => {
    const tableId = await newTable("totals");
    for (const picks of [
      [0, 1, 2],
      [2, 1, 0],
    ]) {
      await startRound(admin, tableId, question(owner));
      await submitPicks(owner, tableId, order(0, 1, 2));
      await submitPicks(guest, tableId, order(...picks));
      await closeRound(admin, tableId);
      await announceResult(admin, tableId);
      if (picks[0] === 0) await nextGame(admin, tableId);
    }
    const row = (await getTableState(admin, tableId)).round!.results!.find(
      (r) => r.userId === guest,
    );
    // 1回目 サンレンタン6 + 2回目 サンレンプク4
    expect(row).toMatchObject({ points: 4, previousTotal: 6, newTotal: 10 });
  });

  it("回答中の状態に、他人・オーナーの選択が含まれない(DBを通しても)", async () => {
    const tableId = await newTable("spoiler");
    await startRound(admin, tableId, question(owner));
    await submitPicks(owner, tableId, order(6, 5, 4));
    await submitPicks(admin, tableId, order(3, 2, 1));
    const json = JSON.stringify(await getTableState(guest, tableId));
    expect(json).not.toContain(JSON.stringify(order(6, 5, 4)));
    expect(json).not.toContain(JSON.stringify(order(3, 2, 1)));
    expect(json).not.toContain("@");
  });

  it("出題で選んだカラーモードが保存され、回答中も、出題待ちに戻ったあとも返る(出題待ちは引き継ぐ)", async () => {
    const tableId = await newTable("theme");
    expect((await getTableState(guest, tableId)).theme).toBe("sky"); // 初回は既定

    await startRound(admin, tableId, { ...question(owner), theme: "ember" });
    expect((await getTableState(guest, tableId)).theme).toBe("ember");
    expect(
      (await prisma.trifectaRound.findFirstOrThrow({ where: { tableId } }))
        .theme,
    ).toBe("ember");

    await submitPicks(owner, tableId, order(0, 1, 2));
    await closeRound(admin, tableId);
    await announceResult(admin, tableId);
    await nextGame(admin, tableId);
    const waiting = await getTableState(guest, tableId);
    expect(waiting.table.phase).toBe("WAITING");
    expect(waiting.theme).toBe("ember");

    // 次の回で別のモードを選ぶと、切り替わる
    await startRound(admin, tableId, { ...question(owner), theme: "mint" });
    expect((await getTableState(guest, tableId)).theme).toBe("mint");
  });

  it("定義にないカラーモードでは、出題できない", async () => {
    const tableId = await newTable("theme-bad");
    await expect(
      startRound(admin, tableId, {
        ...question(owner),
        theme: "neon" as never,
      }),
    ).rejects.toThrow();
  });

  it("オーナーが未回答だと、締め切れない。中止はできる", async () => {
    const tableId = await newTable("owner-none");
    await startRound(admin, tableId, question(owner));
    await submitPicks(guest, tableId, order(0, 1, 2));
    await expectCode(closeRound(admin, tableId), "OWNER_NOT_ANSWERED");

    await cancelRound(admin, tableId);
    const view = await getTableState(guest, tableId);
    expect(view.table.phase).toBe("WAITING");
    expect(view.round).toBeNull();
    // 中止した回の回答は、採点されない
    expect(
      await prisma.trifectaPick.count({
        where: { hitType: { not: null }, round: { tableId } },
      }),
    ).toBe(0);

    // 続けて、次の出題ができる(通し番号は進む)
    await startRound(admin, tableId, question(owner));
    expect((await getTableState(guest, tableId)).round?.seq).toBe(2);
  });

  it("オーナーが回答済みだと、中止できない", async () => {
    const tableId = await newTable("owner-yes");
    await startRound(admin, tableId, question(owner));
    await submitPicks(owner, tableId, order(0, 1, 2));
    await expectCode(cancelRound(admin, tableId), "OWNER_ANSWERED");
  });

  it("状態に合わない操作は拒否する", async () => {
    const tableId = await newTable("state");
    await expectCode(closeRound(admin, tableId), "INVALID_STATE");
    await expectCode(
      submitPicks(guest, tableId, order(0, 1, 2)),
      "INVALID_STATE",
    );
    await expectCode(nextGame(admin, tableId), "INVALID_STATE");
    await startRound(admin, tableId, question(owner));
    await expectCode(
      startRound(admin, tableId, question(owner)),
      "INVALID_STATE",
    );
    await expectCode(nextGame(admin, tableId), "INVALID_STATE");
  });

  it("締め切り後の回答は、拒否する", async () => {
    const tableId = await newTable("late-submit");
    await startRound(admin, tableId, question(owner));
    await submitPicks(owner, tableId, order(0, 1, 2));
    await closeRound(admin, tableId);
    await expectCode(
      submitPicks(guest, tableId, order(0, 1, 2)),
      "INVALID_STATE",
    );
  });

  it("締め切り後に参加した人は、不参加(0点)になる。締め切り前なら、回答できる", async () => {
    const tableId = await newTable("late-join");
    await startRound(admin, tableId, question(owner));
    // 途中参加でも、締め切り前なら回答できる
    await joinOrCreateTable(bulkUsers[0], tableName("late-join"));
    await submitPicks(bulkUsers[0], tableId, order(0, 1, 2));
    await submitPicks(owner, tableId, order(0, 1, 2));
    await closeRound(admin, tableId);
    await announceResult(admin, tableId);
    await joinOrCreateTable(bulkUsers[1], tableName("late-join"));

    const rows = Object.fromEntries(
      (await getTableState(admin, tableId)).round!.results!.map((r) => [
        r.userId,
        r,
      ]),
    );
    expect(rows[bulkUsers[0]]).toMatchObject({ kind: "SCORED", points: 6 });
    expect(rows[bulkUsers[1]]).toMatchObject({ kind: "ABSENT", points: 0 });
  });
});

describe("回答公開", () => {
  /** 締め切って、回答公開の段階にしたテーブルを作る(オーナーと guest が回答済み)。 */
  async function presentingTable(label: string) {
    const tableId = await newTable(label);
    await startRound(admin, tableId, question(owner));
    await submitPicks(owner, tableId, order(0, 1, 2));
    await submitPicks(guest, tableId, order(3, 4, 5));
    await closeRound(admin, tableId);
    return tableId;
  }

  it("管理者が開けた人の枠は、全員の状態に反映され、正解発表へ進める", async () => {
    const tableId = await presentingTable("present");
    const before = await getTableState(guest, tableId);
    expect(before.table.phase).toBe("PRESENTING");
    expect(before.round?.presenters).toMatchObject([
      { userId: guest, picks: null },
    ]);

    await openPicks(admin, tableId, guest);
    await openPicks(admin, tableId, guest); // 2回押しても、1回分だけ記録する
    expect(
      (await getTableState(owner, tableId)).round?.presenters,
    ).toMatchObject([{ userId: guest, picks: [3, 4, 5] }]);
    expect(
      (await prisma.trifectaRound.findFirstOrThrow({ where: { tableId } }))
        .openedUserIds,
    ).toEqual([guest]);

    await announceResult(admin, tableId);
    expect((await getTableState(guest, tableId)).table.phase).toBe("REVEALED");
  });

  it("管理者以外・オーナーの回答・状態違いは拒否する", async () => {
    const tableId = await presentingTable("present-deny");
    await expectCode(openPicks(guest, tableId, guest), "NOT_ADMIN");
    await expectCode(announceResult(guest, tableId), "NOT_ADMIN");
    // オーナーの回答は正解なので、開けられない
    await expectCode(openPicks(admin, tableId, owner), "NOT_FOUND");
    await expectCode(openPicks(admin, tableId, outsider), "NOT_FOUND");
    await expectCode(nextGame(admin, tableId), "INVALID_STATE");

    await announceResult(admin, tableId);
    await expectCode(openPicks(admin, tableId, guest), "INVALID_STATE");
    await expectCode(announceResult(admin, tableId), "INVALID_STATE");
  });
});

describe("同時に操作が重なったとき", () => {
  it("締め切りと回答が重なっても、採点から漏れた回答も、締め切り後の回答も残らない", async () => {
    const tableId = await newTable("close-race");
    const { tableId: sameId } = await joinOrCreateTable(
      bulkUsers[0],
      tableName("close-race"),
    );
    expect(sameId).toBe(tableId);
    await startRound(admin, tableId, question(owner));
    await submitPicks(owner, tableId, order(0, 1, 2));

    await Promise.allSettled([
      closeRound(admin, tableId),
      submitPicks(guest, tableId, order(0, 1, 3)),
      submitPicks(bulkUsers[0], tableId, order(0, 3, 4)),
    ]);

    // どの順番になっても、保存された回答は、すべて採点されている
    const picks = await prisma.trifectaPick.findMany({
      where: { round: { tableId }, userId: { not: owner } },
    });
    for (const pick of picks) {
      expect(pick.hitType).not.toBeNull();
      expect(pick.points).not.toBeNull();
    }
  });

  it("締め切りを同時に2回押しても、採点は1回だけ", async () => {
    const tableId = await newTable("double-close");
    await startRound(admin, tableId, question(owner));
    await submitPicks(owner, tableId, order(0, 1, 2));
    await submitPicks(guest, tableId, order(0, 1, 2));

    const results = await Promise.allSettled([
      closeRound(admin, tableId),
      closeRound(admin, tableId),
    ]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    await announceResult(admin, tableId);
    const view = await getTableState(admin, tableId);
    expect(view.round!.results!.find((r) => r.userId === guest)?.newTotal).toBe(
      6,
    );
  });
});

describe("管理者の変更", () => {
  it("管理者でなくても、メンバーなら、誰にでも変更できる。変更先はメンバーだけ", async () => {
    const tableId = await newTable("change-admin");
    // 管理者でない guest が、自分に変更できる(管理者がオフラインでも進められるように)
    await changeAdmin(guest, tableId, guest);
    expect((await getTableState(guest, tableId)).table.adminUserId).toBe(guest);
    await changeAdmin(guest, tableId, owner);
    expect((await getTableState(guest, tableId)).table.adminUserId).toBe(owner);

    await expectCode(changeAdmin(guest, tableId, outsider), "NOT_MEMBER");
    // 変更後は、元の管理者は、管理者の操作ができない
    await expectCode(startRound(admin, tableId, question(owner)), "NOT_ADMIN");
  });
});

describe("オンライン判定の記録", () => {
  it("last_seen_at は、15秒たつまで更新しない。たったら更新する", async () => {
    const tableId = await newTable("seen");
    const read = async () =>
      (
        await prisma.trifectaMember.findUniqueOrThrow({
          where: { tableId_userId: { tableId, userId: guest } },
        })
      ).lastSeenAt;

    const base = await read();
    // 14秒後: 更新しない
    await getTableState(
      guest,
      tableId,
      new Date(base.getTime() + LAST_SEEN_UPDATE_MS - 1000),
    );
    expect((await read()).getTime()).toBe(base.getTime());
    // 15秒後: 更新する
    const later = new Date(base.getTime() + LAST_SEEN_UPDATE_MS);
    await getTableState(guest, tableId, later);
    expect((await read()).getTime()).toBe(later.getTime());
  });
});
