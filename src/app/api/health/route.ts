/**
 * ヘルスチェック(アプリが正常に動いているかの確認)用のAPI。
 * 本番の Render が呼び出すので、ログインなしで使える公開パスにしている。
 */
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/** ビルド時に作った結果を使い回さず、リクエストのたびに実行して、今の状態を返す。 */
export const dynamic = "force-dynamic";

/**
 * アプリとデータベースの両方が使える状態かを確認して、結果を返す。
 */
export async function GET() {
  try {
    // データは要らないので、一番軽い問い合わせで、DBに接続できることだけを確かめる
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({ status: "ok" });
  } catch (error) {
    // 誰でも呼べるAPIなので、内部の情報が漏れないように、エラーの詳細はサーバーのログにだけ残す
    console.error("health check failed:", error);
    // 503(サービスを利用できない)を返して、異常であることを呼び出し元に伝える
    return NextResponse.json({ status: "error" }, { status: 503 });
  }
}