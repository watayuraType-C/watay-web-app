/**
 * 管理画面の入力値の検査(schema.ts)のテスト。
 */
import { describe, expect, it } from "vitest";
import { roleChangeSchema } from "./schema";

describe("roleChangeSchema", () => {
  it.each(["user", "none", ""])("定義された値 %j は通す", (role) => {
    const input = { featureKey: "ramen-concierge", role };
    expect(roleChangeSchema.safeParse(input).success).toBe(true);
  });

  it.each([
    { featureKey: "ramen-concierge", role: "editor" },
    { featureKey: "unknown", role: "user" },
    { featureKey: "unknown", role: "" },
  ])("定義に無い組み合わせ %j は通さない", (input) => {
    expect(roleChangeSchema.safeParse(input).success).toBe(false);
  });
});
