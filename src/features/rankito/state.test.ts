/**
 * 状態の組み立て(state.ts)のテスト。特に、ネタバレ防止(開くまで数字や点を返さない)を確かめる。
 */
import { describe, expect, it } from "vitest";
import { buildRankitoState, type Phase, type RawState } from "./state";

const NOW = new Date("2026-12-29T12:00:00Z");

/** 3人(a=管理者・b・c)と、見ているだけの人(d)がいるテーブル。並びは b, a, c。 */
function raw(phase: Phase, revealedCount = 0): RawState {
  return {
    table: { id: "t1", name: "テーブル", adminUserId: "a", phase },
    members: ["a", "b", "c", "d"].map((userId) => ({
      userId,
      name: `名前${userId}`,
      joinedAt: NOW,
      lastSeenAt: NOW,
    })),
    round: {
      id: "r1",
      seq: 1,
      topic: "お題",
      lowLabel: "小",
      highLabel: "大",
      theme: "melon",
      orderedUserIds: ["b", "a", "c"],
      revealedCount,
    },
    cards: [
      { userId: "a", number: 71, hint: "たとえa" },
      { userId: "b", number: 83, hint: "たとえb" },
      { userId: "c", number: 97, hint: null },
    ],
    totals: { a: 5, b: 3 },
  };
}

/** 返す状態のうち、カードの数字だけを、並びの順に取り出す。 */
const numbers = (state: RawState, viewer: string) =>
  buildRankitoState(state, viewer, NOW).round!.cards.map((c) => c.number);

describe("相談中(TALKING)", () => {
  it("自分の数字だけを返し、他の人の数字は、管理者にも返さない", () => {
    const view = buildRankitoState(raw("TALKING"), "a", NOW);
    expect(view.round?.myNumber).toBe(71);
    const json = JSON.stringify(view);
    expect(json).not.toContain("83");
    expect(json).not.toContain("97");
  });

  it("たとえと並びは返す。点と合計は返さない", () => {
    const view = buildRankitoState(raw("TALKING"), "b", NOW);
    expect(view.round?.cards.map((c) => [c.userId, c.hint])).toEqual([
      ["b", "たとえb"],
      ["a", "たとえa"],
      ["c", null],
    ]);
    expect(view.round?.cards.every((c) => c.result === null)).toBe(true);
    expect(view.standings).toBeNull();
  });

  it("今回の参加者でない人には、どの数字も返さない", () => {
    const view = buildRankitoState(raw("TALKING"), "d", NOW);
    expect(view.round?.myNumber).toBeNull();
    expect(JSON.stringify(view)).not.toMatch(/71|83|97/);
  });

  it("開いた枚数の値がおかしくても、数字は返さない", () => {
    expect(numbers(raw("TALKING", 3), "d")).toEqual([null, null, null]);
  });
});

describe("めくり中(REVEALING)", () => {
  it("先頭から、開いた枚数の分だけ、数字を返す", () => {
    expect(numbers(raw("REVEALING", 0), "d")).toEqual([null, null, null]);
    expect(numbers(raw("REVEALING", 2), "d")).toEqual([83, 71, null]);
  });

  it("点・正しい順位・合計は、まだ返さない", () => {
    const view = buildRankitoState(raw("REVEALING", 2), "d", NOW);
    expect(view.round?.cards.every((c) => c.result === null)).toBe(true);
    expect(view.standings).toBeNull();
  });
});

describe("結果(FINISHED)と出題待ち(WAITING)", () => {
  it("結果では、全部の数字・正しい順位・点・合計を返す", () => {
    const view = buildRankitoState(raw("FINISHED", 3), "d", NOW);
    expect(view.round?.cards.map((c) => [c.number, c.result])).toEqual([
      [83, { correctRank: 2, point: 0 }],
      [71, { correctRank: 1, point: 0 }],
      [97, { correctRank: 3, point: 1 }],
    ]);
    expect(view.standings?.map((s) => [s.userId, s.total, s.rank])).toEqual([
      ["a", 5, 1],
      ["b", 3, 2],
      ["c", 0, 3],
      ["d", 0, 3],
    ]);
  });

  it("出題待ちでは、回の情報を返さず、直前の回のカラーモードを引き継ぐ", () => {
    const view = buildRankitoState(raw("WAITING"), "a", NOW);
    expect(view.round).toBeNull();
    expect(view.theme).toBe("melon");
    expect(view.standings).not.toBeNull();
    expect(JSON.stringify(view)).not.toMatch(/71|83|97/);
  });
});
