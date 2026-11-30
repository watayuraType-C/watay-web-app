/**
 * proxy(各リクエストがページやAPIに届く前に実行される処理)。
 * ログインしていないと思われるアクセスを、ログイン画面へ送る。
 * 簡易的な振り分けなので、本当のログイン確認は、各ページ・APIの `auth()` で行う。
 */
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/** ログインなしで開けるパス。それぞれの下の階層も含む。公開ページを増やすときは、ここに追加する。 */
const PUBLIC_PATHS = ["/login", "/privacy", "/api/auth", "/api/health"];

/**
 * Auth.js がセッションの識別に使う Cookie(ブラウザに保存される小さなデータ)の名前。
 * HTTPS で接続しているときは、`__Secure-` が付いた名前になる。
 */
const SESSION_COOKIES = [
  "authjs.session-token",
  "__Secure-authjs.session-token",
];

/**
 * 公開パス以外へのアクセスで、セッションの Cookie が無ければ、ログイン画面へ送る。
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  // 単純な前方一致だと `/login-xxx` のような別のパスまで公開されるので、
  // 完全一致か、「/」で区切られた下の階層だけを公開扱いにする
  const isPublic = PUBLIC_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
  if (isPublic) {
    return NextResponse.next();
  }

  // ここで見るのは Cookie の有無だけで、中身が有効かは確かめない
  const hasSession = SESSION_COOKIES.some((name) => request.cookies.has(name));
  if (!hasSession) {
    // 本番はプロキシ(中継サーバー)の内側で動くため、request.url が公開URLと違うことがある。
    // リダイレクト先を間違えないように、公開URLを設定する AUTH_URL を優先する
    const base = process.env.AUTH_URL ?? request.url;
    const loginUrl = new URL("/login", base);
    // ログイン後に、元のページへ戻れるようにする
    loginUrl.searchParams.set("callbackUrl", pathname + search);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

/** proxy を実行する対象の設定。 */
export const config = {
  // ビルドで生成されるファイルや画像は、ログイン確認が要らないので、対象から外す
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};