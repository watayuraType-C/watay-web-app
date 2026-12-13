/**
 * 登録の会話の進み方(register-flow.ts)のテスト。
 */
import { describe, expect, it } from "vitest";
import { initialState, registerFlow, type FlowEvent } from "./register-flow";
import { EMPTY_TASTE } from "./schema";

/** テスト用の店。 */
const shop = { placeId: "p1", name: "店A", address: "住所A" };

/** 最初から、出来事を順に起こした後の状態を返す。 */
const run = (...events: FlowEvent[]) =>
  events.reduce(registerFlow, initialState);

/** 全項目を入力して、確認カードまで進める出来事。 */
const toConfirm: FlowEvent[] = [
  { type: "text", text: "店A" },
  { type: "shopsFound", shops: [shop] },
  { type: "pickShop", shop },
  { type: "text", text: "味噌ラーメン" },
  { type: "rating", rating: 4 },
  { type: "text", text: "おいしい" },
];

describe("registerFlow", () => {
  it("店 → 料理名 → 星 → 感想 の順に聞いて、確認する", () => {
    const state = run(...toConfirm);

    expect(state.step).toBe("confirm");
    expect(state.draft).toEqual({
      shop,
      dishName: "味噌ラーメン",
      rating: 4,
      comment: "おいしい",
    });
  });

  it("最初の文で分かった項目は、聞かない", () => {
    const state = run(
      { type: "text", text: "店Aで味噌。星4。おいしい" },
      {
        type: "parsed",
        values: { dishName: "味噌", rating: 4, comment: "おいしい" },
      },
      { type: "shopsFound", shops: [shop] },
      { type: "pickShop", shop },
    );

    expect(state.step).toBe("confirm");
  });

  it("感想を直すと、味の特徴を作り直す", () => {
    const state = run(
      ...toConfirm,
      { type: "taste", taste: EMPTY_TASTE },
      { type: "fix" },
      { type: "fixItem", item: "comment" },
    );
    expect(state.draft.taste).toBeUndefined();
  });

  it("候補が無ければ、店の入力に戻る", () => {
    expect(run({ type: "shopsFound", shops: [] }).step).toBe("shop");
  });

  it("空の入力では、進まない", () => {
    expect(run({ type: "text", text: "  " })).toBe(initialState);
  });

  it("直した項目だけを聞き直して、確認に戻る", () => {
    const fixing = run(
      ...toConfirm,
      { type: "fix" },
      { type: "fixItem", item: "rating" },
    );
    expect(fixing.step).toBe("rating");

    const fixed = registerFlow(fixing, { type: "rating", rating: 2 });
    expect(fixed.step).toBe("confirm");
    expect(fixed.draft).toMatchObject({ rating: 2, comment: "おいしい" });
  });

  it("やめると、入力を捨てる", () => {
    const state = run(...toConfirm, { type: "cancel" });

    expect(state.step).toBe("shop");
    expect(state.draft).toEqual({});
  });

  it("保存に失敗したら、確認カードのままにする", () => {
    const state = run(...toConfirm, { type: "failed", message: "失敗" });
    expect(state.step).toBe("confirm");
  });

  it("店名は、吹き出しに入れない(帰属表示が必要なため)", () => {
    const state = run(...toConfirm);
    const texts = state.messages.slice(3).map((message) => message.text);
    expect(texts.join()).not.toContain(shop.name);
  });
});
