/**
 * Route Handler(URLを開いたときにサーバー側で動く処理)から、同じサイト内へ送るための関数。
 */
import { NextResponse } from "next/server";

/**
 * 同じサイト内の `path` へ、リダイレクトする。
 * 本番はプロキシ(中継サーバー)の内側で動くため、`request.url` が公開URLと違うことがある。
 * リダイレクト先を間違えないように、公開URLを設定する `AUTH_URL` を優先する(`proxy.ts` と同じ理由)。
 */
export function redirectTo(request: Request, path: string) {
  const base = process.env.AUTH_URL ?? request.url;
  return NextResponse.redirect(new URL(path, base));
}
