/**
 * 役割の決まり方(resolve-role.ts)のテスト。
 */
import { describe, expect, it } from "vitest";
import type { SpecialFeature } from "./registry";
import { resolveRole } from "./resolve-role";

/** 段階が複数ある場合も確かめられるようにした、テスト用の機能。 */
const feature: SpecialFeature = {
  key: "sample",
  name: "テスト用",
  path: "/sample",
  kind: "special",
  roles: ["none", "viewer", "editor"],
};

describe("resolveRole", () => {
  it("Admin は、個別の設定が none でも、最上位の役割になる", () => {
    expect(resolveRole(feature, { isAdmin: true, userRole: "none" })).toBe(
      "editor",
    );
  });

  it("個別の役割は、既定の役割より優先する", () => {
    expect(
      resolveRole(feature, {
        isAdmin: false,
        userRole: "editor",
        defaultRole: "viewer",
      }),
    ).toBe("editor");
  });

  it("個別の役割が none なら、既定があっても使えない", () => {
    expect(
      resolveRole(feature, {
        isAdmin: false,
        userRole: "none",
        defaultRole: "viewer",
      }),
    ).toBeNull();
  });

  it("個別の設定が無ければ、既定の役割になる", () => {
    expect(
      resolveRole(feature, { isAdmin: false, defaultRole: "viewer" }),
    ).toBe("viewer");
  });

  it("既定の役割が none なら、使えない", () => {
    expect(
      resolveRole(feature, { isAdmin: false, defaultRole: "none" }),
    ).toBeNull();
  });

  it("どの設定も無ければ、使えない", () => {
    expect(resolveRole(feature, { isAdmin: false })).toBeNull();
  });

  it("定義に無い個別の役割は、既定に従う", () => {
    expect(
      resolveRole(feature, {
        isAdmin: false,
        userRole: "removed",
        defaultRole: "viewer",
      }),
    ).toBe("viewer");
  });

  it("定義に無い既定の役割は、使えない扱いにする", () => {
    expect(
      resolveRole(feature, { isAdmin: false, defaultRole: "removed" }),
    ).toBeNull();
  });
});
