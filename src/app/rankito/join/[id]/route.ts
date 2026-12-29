/**
 * テーブルの参加リンク(`/rankito/join/<テーブルID>`)。開くと、そのテーブルに参加して、ゲーム画面へ移る。
 * 画面の表示ではなく Route Handler(URLを開いたときにサーバー側で動く処理)にしているのは、
 * 「参加する」というデータの変更を、画面の描画の途中で行わないため。
 */
import { redirectTo } from "@/features/game/redirect-to";
import { joinTableById, RankitoError } from "@/features/rankito/repository";
import { getRankitoAccess } from "@/features/rankito/require-rankito-user";
import { idSchema } from "@/features/game/schema";

/**
 * ログインと権限を確かめてから、参加して、ゲーム画面へ送る。
 * 未ログインの人は、`proxy.ts` が、ログイン画面へ送って、ログイン後にこのリンクへ戻す。
 * ここでは、Cookieが有効かどうかも含めて、あらためて確認する。
 */
export async function GET(
  request: Request,
  { params }: RouteContext<"/rankito/join/[id]">,
) {
  const access = await getRankitoAccess();
  if (!access.ok) {
    const path =
      access.reason === "unauthenticated" ? "/login" : "/rankito/none";
    return redirectTo(request, path);
  }

  const id = idSchema.safeParse((await params).id);
  if (!id.success) return redirectTo(request, "/rankito?join=notfound");

  try {
    const { tableId } = await joinTableById(access.user.id, id.data);
    return redirectTo(request, `/rankito/t/${tableId}`);
  } catch (error) {
    if (error instanceof RankitoError) {
      // 入口の画面に、理由を表示する(満員・テーブルが無い)
      const reason = error.code === "TABLE_FULL" ? "full" : "notfound";
      return redirectTo(request, `/rankito?join=${reason}`);
    }
    throw error;
  }
}
