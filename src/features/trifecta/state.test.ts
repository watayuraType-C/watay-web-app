/**
 * 状態の組み立て(state.ts)のテスト。特に、ネタバレ防止(締め切り前に選択や点を返さない)を確かめる。
 */
import { describe, expect, it } from "vitest";
import { buildTableState, type RawState } from "./state";

const NOW = new Date("2026-12-19T12:00:00Z");
const seconds = (n: number) => new Date(NOW.getTime() - n * 1000);

// 登場人物: owner=出題者、guest・other=参加者、admin=管理者(参加者でもある)。
// 各人の選択は、互いに違う並びにして、レスポンスの文字列(JSON)に含まれるかで、漏れを調べる
const PICKS_OWNER = [4, 5, 6, 0, 1, 2, 3];
const PICKS_GUEST = [1, 2, 3, 0, 4, 5, 6];
const PICKS_OTHER = [3, 2, 1, 0, 4, 5, 6];
const PICKS_ADMIN = [0, 6, 5, 1, 2, 3, 4];

/** 回答中の材料。全員が回答済みで、メールアドレスのような余計な項目は無い。 */
function openRaw(): RawState {
  return {
    table: {
      id: "t1",
      name: "テーブル",
      adminUserId: "admin",
      phase: "ANSWERING",
    },
    members: [
      {
        userId: "owner",
        name: "出題者",
        joinedAt: seconds(100),
        lastSeenAt: seconds(1),
      },
      {
        userId: "guest",
        name: "参加者",
        joinedAt: seconds(100),
        lastSeenAt: seconds(31),
      },
      {
        userId: "other",
        name: null,
        joinedAt: seconds(100),
        lastSeenAt: seconds(5),
      },
      {
        userId: "admin",
        name: "管理者",
        joinedAt: seconds(100),
        lastSeenAt: seconds(0),
      },
    ],
    round: {
      id: "r1",
      seq: 1,
      question: "質問",
      options: ["a", "b", "c", "d", "e", "f", "g"],
      ownerUserId: "owner",
      theme: "sakura",
      status: "OPEN",
      closedAt: null,
      openedUserIds: [],
    },
    picks: [
      { userId: "owner", picks: PICKS_OWNER, hitType: null, points: null },
      { userId: "guest", picks: PICKS_GUEST, hitType: null, points: null },
      { userId: "other", picks: PICKS_OTHER, hitType: null, points: null },
      { userId: "admin", picks: PICKS_ADMIN, hitType: null, points: null },
    ],
    // 回答中でも、材料に合計が入っていても、返さないことを確かめるため、わざと入れる
    totals: { owner: 0, guest: 10, other: 7, admin: 3 },
  };
}

/** 締め切り後の材料。 */
function closedRaw(): RawState {
  const raw = openRaw();
  raw.table.phase = "REVEALED";
  raw.round!.status = "CLOSED";
  raw.round!.closedAt = seconds(10);
  raw.picks = [
    { userId: "owner", picks: PICKS_OWNER, hitType: null, points: null },
    { userId: "guest", picks: PICKS_GUEST, hitType: "NONE", points: 0 },
    { userId: "other", picks: PICKS_OTHER, hitType: "TAN", points: 1 },
  ];
  // admin は、回答せずに締め切りを迎えた(未回答)
  raw.totals = { owner: 0, guest: 10, other: 7, admin: 3 };
  return raw;
}

describe("回答中のネタバレ防止", () => {
  it.each(["guest", "admin", "other"])(
    "オーナーでない%sに、オーナーの選択も他人の選択も、種類も点も、合計も含めない",
    (viewer) => {
      const view = buildTableState(openRaw(), viewer, NOW);
      const json = JSON.stringify(view);

      for (const secret of [
        PICKS_OWNER,
        PICKS_GUEST,
        PICKS_OTHER,
        PICKS_ADMIN,
      ]) {
        const mine = view.round?.myPicks;
        if (mine && JSON.stringify(mine) === JSON.stringify(secret)) continue;
        expect(json).not.toContain(JSON.stringify(secret));
      }
      expect(view.round?.ownerPicks).toBeNull();
      expect(view.round?.results).toBeNull();
      expect(view.standings).toBeNull();
      expect(json).not.toContain("hitType");
      expect(json).not.toContain("points");
      expect(json).not.toContain("total");
    },
  );

  it("返すのは、誰が回答済みかと、自分の選択だけ", () => {
    const view = buildTableState(openRaw(), "guest", NOW);
    expect(view.round?.answeredUserIds.sort()).toEqual([
      "admin",
      "guest",
      "other",
      "owner",
    ]);
    expect(view.round?.myPicks).toEqual(PICKS_GUEST);
  });

  it("オーナー本人には、自分の選択だけが含まれる", () => {
    const view = buildTableState(openRaw(), "owner", NOW);
    expect(view.round?.myPicks).toEqual(PICKS_OWNER);
    expect(view.round?.ownerPicks).toBeNull();
    const json = JSON.stringify(view);
    expect(json).not.toContain(JSON.stringify(PICKS_GUEST));
    expect(json).not.toContain(JSON.stringify(PICKS_OTHER));
  });

  it("管理者でも、他人の選択は含まれない", () => {
    const view = buildTableState(openRaw(), "admin", NOW);
    const json = JSON.stringify(view);
    expect(json).not.toContain(JSON.stringify(PICKS_OWNER));
    expect(json).not.toContain(JSON.stringify(PICKS_GUEST));
  });

  it("未回答の人の myPicks は null", () => {
    const raw = openRaw();
    raw.picks = raw.picks.filter((p) => p.userId !== "guest");
    const view = buildTableState(raw, "guest", NOW);
    expect(view.round?.myPicks).toBeNull();
    expect(view.round?.answeredUserIds).not.toContain("guest");
  });
});

describe("締め切り後", () => {
  it("オーナーの選択と、全員分の結果・合計を返す", () => {
    const view = buildTableState(closedRaw(), "guest", NOW);
    expect(view.round?.status).toBe("CLOSED");
    expect(view.round?.ownerPicks).toEqual(PICKS_OWNER);

    const rows = view.round!.results!;
    // 新しい合計の降順: guest(10) > other(7) → ここに今回分が入っている。admin(3)、owner(0)
    expect(rows.map((r) => r.userId)).toEqual([
      "guest",
      "other",
      "admin",
      "owner",
    ]);
    const other = rows.find((r) => r.userId === "other")!;
    expect(other).toMatchObject({
      kind: "SCORED",
      hitType: "TAN",
      points: 1,
      previousTotal: 6,
      newTotal: 7,
      picks: PICKS_OTHER,
    });
  });

  it("出題者・未回答は、区別して表示する", () => {
    const rows = buildTableState(closedRaw(), "guest", NOW).round!.results!;
    expect(rows.find((r) => r.userId === "owner")).toMatchObject({
      kind: "OWNER",
      points: null,
    });
    expect(rows.find((r) => r.userId === "admin")).toMatchObject({
      kind: "UNANSWERED",
      points: 0,
      previousTotal: 3,
      newTotal: 3,
    });
  });

  it("締め切り後に参加した人は、不参加(0点)", () => {
    const raw = closedRaw();
    raw.members.push({
      userId: "late",
      name: "遅れた人",
      joinedAt: seconds(1),
      lastSeenAt: seconds(0),
    });
    const rows = buildTableState(raw, "guest", NOW).round!.results!;
    expect(rows.find((r) => r.userId === "late")).toMatchObject({
      kind: "ABSENT",
      points: 0,
      newTotal: 0,
    });
  });

  it("同点は同じ順位になる", () => {
    const raw = closedRaw();
    raw.totals = { owner: 5, guest: 10, other: 10, admin: 3 };
    const rows = buildTableState(raw, "guest", NOW).round!.results!;
    expect(rows.map((r) => r.rank)).toEqual([1, 1, 3, 4]);
  });
});

describe("中止・出題待ち", () => {
  it("中止した回は、何も含まれない(選択も、結果も)", () => {
    const raw = openRaw();
    raw.table.phase = "WAITING";
    raw.round!.status = "CANCELED";
    const view = buildTableState(raw, "guest", NOW);
    expect(view.round).toBeNull();
    const json = JSON.stringify(view);
    for (const secret of [PICKS_OWNER, PICKS_GUEST, PICKS_OTHER, PICKS_ADMIN]) {
      expect(json).not.toContain(JSON.stringify(secret));
    }
  });

  it("出題待ちでは、回の情報を返さず、合計点の順位だけを返す", () => {
    const raw = closedRaw();
    raw.table.phase = "WAITING";
    const view = buildTableState(raw, "guest", NOW);
    expect(view.round).toBeNull();
    expect(view.standings?.map((s) => [s.userId, s.total, s.rank])).toEqual([
      ["guest", 10, 1],
      ["other", 7, 2],
      ["admin", 3, 3],
      ["owner", 0, 4],
    ]);
    expect(JSON.stringify(view)).not.toContain(JSON.stringify(PICKS_OWNER));
  });
});

describe("メンバー", () => {
  it("30秒以内に来ていればオンライン、それより前ならオフライン", () => {
    const view = buildTableState(openRaw(), "guest", NOW);
    const online = Object.fromEntries(
      view.members.map((m) => [m.userId, m.online]),
    );
    expect(online).toEqual({
      owner: true,
      guest: false,
      other: true,
      admin: true,
    });
  });

  it("名前が無い人は「名無し」と表示し、メールアドレスは含めない", () => {
    const view = buildTableState(openRaw(), "guest", NOW);
    expect(view.members.find((m) => m.userId === "other")?.displayName).toBe(
      "名無し",
    );
    expect(JSON.stringify(view)).not.toContain("email");
  });
});

describe("カラーモード", () => {
  it("回答中・発表済みは、その回のモードを返す", () => {
    expect(buildTableState(openRaw(), "guest", NOW).theme).toBe("sakura");
    expect(buildTableState(closedRaw(), "guest", NOW).theme).toBe("sakura");
  });

  it("出題待ちは、直前の回のモードを引き継ぐ(次のゲームへ進んだあと・中止したあと)", () => {
    const next = closedRaw();
    next.table.phase = "WAITING";
    expect(buildTableState(next, "guest", NOW).theme).toBe("sakura");

    const canceled = openRaw();
    canceled.table.phase = "WAITING";
    canceled.round!.status = "CANCELED";
    expect(buildTableState(canceled, "guest", NOW).theme).toBe("sakura");
  });

  it("まだ出題がなければ、既定のモード。定義にない値も、既定に戻す", () => {
    const none = openRaw();
    none.table.phase = "WAITING";
    none.round = null;
    none.picks = [];
    expect(buildTableState(none, "guest", NOW).theme).toBe("sky");

    const unknown = openRaw();
    unknown.round!.theme = "deleted-theme";
    expect(buildTableState(unknown, "guest", NOW).theme).toBe("sky");
  });
});

describe("回答公開中(PRESENTING)", () => {
  /** 締め切り後で、正解発表の前の材料。guest の分だけ開けてある。 */
  function presentingRaw(): RawState {
    const raw = closedRaw();
    raw.table.phase = "PRESENTING";
    raw.round!.openedUserIds = ["guest"];
    return raw;
  }

  it("開けた人の上位3つだけを返し、正解・点・合計は返さない", () => {
    const view = buildTableState(presentingRaw(), "admin", NOW);
    expect(view.round?.ownerPicks).toBeNull();
    expect(view.round?.results).toBeNull();
    expect(view.standings).toBeNull();

    const byId = Object.fromEntries(
      view.round!.presenters!.map((p) => [p.userId, p.picks]),
    );
    // オーナーと、未回答の admin は、参加者の一覧に入れない
    expect(byId).toEqual({
      guest: PICKS_GUEST.slice(0, 3),
      other: null,
    });

    const json = JSON.stringify(view);
    expect(json).not.toContain(
      JSON.stringify(PICKS_OWNER.slice(0, 3)).slice(1, -1),
    );
    expect(json).not.toContain(
      JSON.stringify(PICKS_OTHER.slice(0, 3)).slice(1, -1),
    );
  });
});
