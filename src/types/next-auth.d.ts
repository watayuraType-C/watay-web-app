/**
 * Auth.js の型に、このアプリ独自の項目(ユーザーのIDと権限)を追加する型定義。
 * 実際の値は、`src/auth.ts` の session コールバックでセッションに載せる。
 */
import type { DefaultSession } from "next-auth";
import type { Role } from "@/generated/prisma/enums";

// 型の拡張(ライブラリが定義した型に、項目を書き足すこと)
declare module "next-auth" {
  /** `auth()` で受け取る、ログイン中の情報。 */
  interface Session {
    // 標準の項目(名前、メールアドレスなど)を残したまま、追加する
    user: {
      id: string;
      role: Role;
    } & DefaultSession["user"];
  }

  /** DBから読み込むユーザー。 */
  interface User {
    /** 権限(一般ユーザーか、管理者か)。 */
    role: Role;
  }
}