/**
 * 挑戦5の画面が短い間隔で呼ぶ、状態取得API。距離を、すぐ画面に反映するために使う。
 */
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { getFeatureRole } from "@/features/access";
import { getChaseState } from "@/features/otoshidama2027/chase-repository";
import { OTOSHIDAMA2027 } from "@/features/registry";

/** ビルド時の結果を使い回さず、リクエストのたびに、今の状態を返す。 */
export const dynamic = "force-dynamic";

/** すぐ変わる状態なので、ブラウザや中継サーバーに保存させない。 */
const NO_STORE = { "Cache-Control": "no-store" };

/** ログインと役割を確認して、状態を返す。 */
export async function GET() {
  // API は、proxy.ts のCookie判定だけに頼らず、ここでも確認する
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "ログインしてください" }, { status: 401 });
  }
  if ((await getFeatureRole(session.user, OTOSHIDAMA2027)) === null) {
    return NextResponse.json({ error: "権限がありません" }, { status: 403 });
  }
  return NextResponse.json(await getChaseState(), { headers: NO_STORE });
}
