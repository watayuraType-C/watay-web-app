/**
 * テーブルの参加リンク(`/trifecta/join/<テーブルID>`)。開くと、そのテーブルに参加して、ゲーム画面へ移る。
 * 画面の表示ではなく Route Handler(URLを開いたときにサーバー側で動く処理)にしているのは、
 * 「参加する」というデータの変更を、画面の描画の途中で行わないため。
 */
import { NextResponse } from "next/server";
import { joinTableById, TrifectaError } from "@/features/trifecta/repository";
import { getTrifectaAccess } from "@/features/trifecta/require-trifecta-user";
import { idSchema } from "@/features/trifecta/schema";

/**
 * ログインと権限を確かめてから、参加して、ゲーム画面へ送る。
 * 未ログインの人は、`proxy.ts` が、ログイン画面へ送って、ログイン後にこのリンクへ戻す。
 * ここでは、Cookieが有効かどうかも含めて、あらためて確認する。
 */
export async function GET(
  request: Request,
  { params }: RouteContext<"/trifecta/join/[id]">,
) {
  const access = await getTrifectaAccess();
  if (!access.ok) {
    const path =
      access.reason === "unauthenticated" ? "/login" : "/trifecta/none";
    return redirectTo(request, path);
  }

  const id = idSchema.safeParse((await params).id);
  if (!id.success) return redirectTo(request, "/trifecta?join=notfound");

  try {
    const { tableId } = await joinTableById(access.user.id, id.data);
    return redirectTo(request, `/trifecta/t/${tableId}`);
  } catch (error) {
    if (error instanceof TrifectaError) {
      // 入口の画面に、理由を表示する(満員・テーブルが無い)
      const reason = error.code === "TABLE_FULL" ? "full" : "notfound";
      return redirectTo(request, `/trifecta?join=${reason}`);
    }
    throw error;
  }
}

/**
 * 同じサイト内の `path` へ、リダイレクトする。
 * 本番はプロキシ(中継サーバー)の内側で動くため、`request.url` が公開URLと違うことがある。
 * リダイレクト先を間違えないように、公開URLを設定する `AUTH_URL` を優先する(`proxy.ts` と同じ理由)。
 */
function redirectTo(request: Request, path: string) {
  const base = process.env.AUTH_URL ?? request.url;
  return NextResponse.redirect(new URL(path, base));
}
