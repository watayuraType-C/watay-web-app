/**
 * 記録の管理の進み方(logs-flow.ts)のテスト。
 */
import { describe, expect, it } from "vitest";
import {
  filterLogs,
  logsFlow,
  type LogsEvent,
  type LogsState,
  type LogView,
} from "./logs-flow";
import { EMPTY_TASTE } from "./schema";

/** テスト用の記録。 */
const log: LogView = {
  id: "1",
  shopName: "麺屋ABC",
  dishName: "味噌ラーメン",
  rating: 4,
  comment: "おいしい",
  taste: { ...EMPTY_TASTE, ramenType: "味噌" },
  createdDate: "2026/12/13",
};

/** 一覧の状態から、出来事を順に起こした後の状態を返す。 */
const run = (...events: LogsEvent[]) =>
  events.reduce<LogsState>(logsFlow, { mode: "list" });

describe("logsFlow", () => {
  it("星だけ直した場合は、味の特徴をそのまま使う", () => {
    const state = run(
      { type: "edit", target: log },
      { type: "pickItem", item: "rating" },
      { type: "rating", rating: 2 },
    );

    expect(state).toMatchObject({
      mode: "confirm",
      draft: { rating: 2, taste: log.taste },
    });
  });

  it("感想を直すと、味の特徴を作り直す", () => {
    const state = run(
      { type: "edit", target: log },
      { type: "pickItem", item: "comment" },
      { type: "text", text: "しょっぱい" },
    );

    expect(state).toMatchObject({ mode: "confirm" });
    expect("draft" in state && state.draft.taste).toBeUndefined();
  });

  it("感想を元に戻すと、元の味の特徴に戻る", () => {
    const state = run(
      { type: "edit", target: log },
      { type: "pickItem", item: "comment" },
      { type: "text", text: "しょっぱい" },
      { type: "editMore" },
      { type: "pickItem", item: "comment" },
      { type: "text", text: log.comment },
    );

    expect("draft" in state && state.draft.taste).toBe(log.taste);
  });

  it("保存や削除に失敗したら、確認カードのままにする", () => {
    expect(run({ type: "delete", target: log }, { type: "failed" })).toEqual({
      mode: "delete",
      target: log,
      error: true,
    });
  });
});

describe("filterLogs", () => {
  it("店名か料理名で絞り込み、全角と半角の違いは無視する", () => {
    expect(filterLogs([log], "ａｂｃ")).toEqual([log]);
    expect(filterLogs([log], "味噌")).toEqual([log]);
    expect(filterLogs([log], "塩")).toEqual([]);
  });

  it("店名が取得できない記録も、料理名で見つかる", () => {
    const nameless = { ...log, shopName: null };
    expect(filterLogs([nameless], "味噌")).toEqual([nameless]);
  });
});
