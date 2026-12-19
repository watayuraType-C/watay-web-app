/**
 * ゲーム画面が2秒ごとに呼ぶ、状態取得API。
 * 閲覧者ごとに返す内容を変える(締め切り前は、オーナーや他人の選択を含めない)。
 * 呼ぶたびに、自分の「最後に来た時刻」も記録する(15秒に1回まで)。
 */
import { NextResponse } from "next/server";
import { getTrifectaAccess } from "@/features/trifecta/require-trifecta-user";
import { getTableState, TrifectaError } from "@/features/trifecta/repository";
import { idSchema } from "@/features/trifecta/schema";

/** ビルド時の結果を使い回さず、リクエストのたびに、今の状態を返す。 */
export const dynamic = "force-dynamic";

/** 状態は人ごとに違い、すぐ変わるので、ブラウザや中継サーバーに保存させない。 */
const NO_STORE = { "Cache-Control": "no-store" };

/** エラーを、状態コードつきのJSONで返す。 */
function errorResponse(message: string, status: number) {
  return NextResponse.json({ error: message }, { status, headers: NO_STORE });
}

/**
 * ログイン・機能の権限・テーブルのメンバーであることを確認して、状態を返す。
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  // API は、proxy.ts のCookie判定だけに頼らず、ここでも確認する
  const access = await getTrifectaAccess();
  if (!access.ok) {
    return access.reason === "unauthenticated"
      ? errorResponse("ログインしてください", 401)
      : errorResponse("権限がありません", 403);
  }

  const id = idSchema.safeParse((await params).id);
  if (!id.success) {
    return errorResponse("テーブルIDが正しくありません", 400);
  }

  try {
    const state = await getTableState(access.user.id, id.data);
    return NextResponse.json(state, { headers: NO_STORE });
  } catch (error) {
    // 「無いテーブル」と「メンバーでないテーブル」を区別せず、存在を教えない
    if (error instanceof TrifectaError) {
      return errorResponse("このテーブルのメンバーではありません", 403);
    }
    // 内部の情報が漏れないように、詳細はサーバーのログにだけ残す
    console.error("trifecta state failed:", error);
    return errorResponse("状態を取得できませんでした", 500);
  }
}
