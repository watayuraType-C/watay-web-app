/**
 * 状態取得API(route.ts)のテスト。ログイン・権限・メンバーの確認が、API側でも働くことを確かめる。
 * ログインの確認と、DB操作は、差し替えて(モックして)、入口の振る舞いだけを調べる。
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

const { getTrifectaAccess, getTableState } = vi.hoisted(() => ({
  getTrifectaAccess: vi.fn(),
  getTableState: vi.fn(),
}));

vi.mock("@/features/trifecta/require-trifecta-user", () => ({
  getTrifectaAccess,
}));
vi.mock("@/features/trifecta/repository", async () => {
  // TrifectaError は、本物を使う(メンバー外のエラーを、本物と同じ形で作るため)
  const actual = await vi.importActual<
    typeof import("@/features/trifecta/repository")
  >("@/features/trifecta/repository");
  return { ...actual, getTableState };
});

import { TrifectaError } from "@/features/trifecta/repository";
import { GET } from "./route";

/** ルートに渡す、IDの引数。 */
const ctx = (id: string) => ({ params: Promise.resolve({ id }) });
const request = new Request("http://localhost/api/trifecta/tables/x/state");

beforeEach(() => {
  getTrifectaAccess.mockReset();
  getTableState.mockReset();
});

describe("GET /api/trifecta/tables/[id]/state", () => {
  it("未ログインは 401、権限なしは 403(DBには触れない)", async () => {
    getTrifectaAccess.mockResolvedValueOnce({
      ok: false,
      reason: "unauthenticated",
    });
    expect((await GET(request, ctx("t1"))).status).toBe(401);
    getTrifectaAccess.mockResolvedValueOnce({ ok: false, reason: "forbidden" });
    expect((await GET(request, ctx("t1"))).status).toBe(403);
    expect(getTableState).not.toHaveBeenCalled();
  });

  it("メンバーでなければ 403", async () => {
    getTrifectaAccess.mockResolvedValue({ ok: true, user: { id: "u1" } });
    getTableState.mockRejectedValue(new TrifectaError("NOT_MEMBER", "x"));
    expect((await GET(request, ctx("t1"))).status).toBe(403);
  });

  it("IDが不正なら 400", async () => {
    getTrifectaAccess.mockResolvedValue({ ok: true, user: { id: "u1" } });
    expect((await GET(request, ctx(""))).status).toBe(400);
  });

  it("メンバーなら、ログイン中のユーザーのIDで状態を取り、保存させない設定で返す", async () => {
    getTrifectaAccess.mockResolvedValue({ ok: true, user: { id: "u1" } });
    getTableState.mockResolvedValue({ me: "u1" });
    const response = await GET(request, ctx("t1"));
    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(await response.json()).toEqual({ me: "u1" });
    expect(getTableState).toHaveBeenCalledWith("u1", "t1");
  });
});
