/**
 * 認証用のAPI(`/api/auth/` 以下)。ログイン、Googleから戻ってきたときの処理、
 * ログアウトなどのリクエストを受け付ける。処理の中身は、`src/auth.ts` の設定で決まる。
 * `[...nextauth]` は、`/api/auth/` より下のどんなパスも、このファイルで受けるための書き方。
 */
import { handlers } from "@/auth";

/** Auth.js が用意する、GET と POST のリクエストの処理を、そのまま公開する。 */
export const { GET, POST } = handlers;