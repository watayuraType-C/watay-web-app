/** 挑戦1の回答の判定を確かめるテスト。 */
import { describe, expect, it } from "vitest";
import { isCorrectAnswer1 } from "./challenge1";

describe("isCorrectAnswer1", () => {
  it("木曜日の書き方の違いと、空白を許して正解にする", () => {
    for (const answer of ["もく", "モク", "ﾓｸ", " も く　", "木", "木曜日"]) {
      expect(isCorrectAnswer1(answer)).toBe(true);
    }
  });

  it("それ以外は不正解にする", () => {
    for (const answer of ["", "にち", "も", "もくもく"]) {
      expect(isCorrectAnswer1(answer)).toBe(false);
    }
  });
});
