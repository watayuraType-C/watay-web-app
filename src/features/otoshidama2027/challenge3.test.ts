/** 挑戦3の回答とヒントの判定を確かめるテスト。 */
import { describe, expect, it } from "vitest";
import { allHints, findHint, isCorrectAnswer } from "./challenge3";

describe("isCorrectAnswer", () => {
  it("カタカナとひらがなの「ガ」、空白が入った回答を正解にする", () => {
    for (const answer of ["笑ガミ", "笑がみ", " 笑 ガミ　", "笑ｶﾞﾐ"]) {
      expect(isCorrectAnswer(answer)).toBe(true);
    }
  });

  it("それ以外は不正解にする", () => {
    for (const answer of ["", "笑", "えがみ", "笑ガミ!?"]) {
      expect(isCorrectAnswer(answer)).toBe(false);
    }
  });
});

describe("findHint", () => {
  it("自分の役割の暗証番号なら、ヒントを返す(全角の数字も可)", () => {
    expect(findHint("user1", "1234")?.rank).toBe(1);
    expect(findHint("user2", "７７７７")?.rank).toBe(2);
    expect(findHint("user3", "3333")?.rank).toBe(3);
  });

  it("ほかの役割の番号や、席のない役割では、返さない", () => {
    expect(findHint("user1", "7777")).toBeNull();
    expect(findHint("admin", "1234")).toBeNull();
    expect(findHint("user2", "")).toBeNull();
  });

  it("返す内容に、暗証番号を含めない", () => {
    expect(findHint("user1", "1234")).not.toHaveProperty("pin");
    expect(allHints().map((hint) => Object.keys(hint))).toEqual(
      Array(3).fill(["rank", "text"]),
    );
  });
});
