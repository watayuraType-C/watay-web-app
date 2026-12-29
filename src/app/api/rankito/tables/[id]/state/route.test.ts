/**
 * 状態取得API(route.ts)のテスト。ログイン・権限・メンバーの確認が、API側でも働くことを確かめる。
 * ログインの確認と、DB操作は、差し替えて(モックして)、入口の振る舞いだけを調べる。
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

const { getRankitoAccess, getTableState } = vi.hoisted(() => ({
  getRankitoAccess: vi.fn(),
  getTableState: vi.fn(),
}));

vi.mock("@/features/rankito/require-rankito-user", () => ({
  getRankitoAccess,
}));
vi.mock("@/features/rankito/repository", async () => {
  // RankitoError は、本物を使う(メンバー外のエラーを、本物と同じ形で作るため)
  const actual = await vi.importActual<
    typeof import("@/features/rankito/repository")
  >("@/features/rankito/repository");
  return { ...actual, getTableState };
});

import { RankitoError } from "@/features/rankito/repository";
import { GET } from "./route";

/** ルートに渡す、IDの引数。 */
const ctx = (id: string) => ({ params: Promise.resolve({ id }) });
const request = new Request("http://localhost/api/rankito/tables/x/state");

beforeEach(() => {
  getRankitoAccess.mockReset();
  getTableState.mockReset();
});

describe("GET /api/rankito/tables/[id]/state", () => {
  it("未ログインは 401、権限なしは 403(DBには触れない)", async () => {
    getRankitoAccess.mockResolvedValueOnce({
      ok: false,
      reason: "unauthenticated",
    });
    expect((await GET(request, ctx("t1"))).status).toBe(401);
    getRankitoAccess.mockResolvedValueOnce({ ok: false, reason: "forbidden" });
    expect((await GET(request, ctx("t1"))).status).toBe(403);
    expect(getTableState).not.toHaveBeenCalled();
  });

  it("メンバーでなければ 403", async () => {
    getRankitoAccess.mockResolvedValue({ ok: true, user: { id: "u1" } });
    getTableState.mockRejectedValue(new RankitoError("NOT_MEMBER", "x"));
    expect((await GET(request, ctx("t1"))).status).toBe(403);
  });

  it("IDが不正なら 400", async () => {
    getRankitoAccess.mockResolvedValue({ ok: true, user: { id: "u1" } });
    expect((await GET(request, ctx(""))).status).toBe(400);
  });

  it("メンバーなら、ログイン中のユーザーのIDで状態を取り、保存させない設定で返す", async () => {
    getRankitoAccess.mockResolvedValue({ ok: true, user: { id: "u1" } });
    getTableState.mockResolvedValue({ me: "u1" });
    const response = await GET(request, ctx("t1"));
    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(await response.json()).toEqual({ me: "u1" });
    expect(getTableState).toHaveBeenCalledWith("u1", "t1");
  });
});
