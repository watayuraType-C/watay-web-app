/**
 * 認証(誰がログインしているかの確認)の設定。Auth.js を使い、Googleログインを提供する。
 * ログイン状態の確認やログアウトをする処理は、このファイルから関数を読み込んで使う。
 */
import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma } from "@/lib/prisma";

/**
 * アプリで使う認証の機能。
 * `handlers` は認証用APIの処理、`auth` はログイン状態の取得、
 * `signIn` はログイン、`signOut` はログアウトに使う。
 */
export const { handlers, auth, signIn, signOut } = NextAuth({
  // アダプター(Auth.js とDBをつなぐ部品)。認証データを自前のテーブルに保存して、
  // 特定のサービス(Supabase Auth など)に依存しないようにする
  adapter: PrismaAdapter(prisma),
  // セッション(ログインしている状態の記録)を、JWT(情報を詰めた署名付きの文字列)ではなく、DBに保存する
  session: { strategy: "database" },
  // Googleログインのみ。接続に必要なIDと秘密の値は、環境変数から自動で読み込まれる
  providers: [Google],
  // Auth.js の標準の画面ではなく、自分で作ったログイン画面を使う
  pages: { signIn: "/login" },
  callbacks: {
    /**
     * ログインを許可するかを決める。Googleアカウントを持つ人は、誰でもログインできる。
     */
    async signIn({ account, profile }) {
      if (account?.provider === "google") {
        // 本人のものと確認されていないメールアドレスでの、なりすましを防ぐ
        return profile?.email_verified === true;
      }
      return true;
    },
    /**
     * アプリが受け取るセッションに、ユーザーのIDと権限を追加する。
     */
    session({ session, user }) {
      // ページやAPIで、「誰か」と「何をしてよいか」を判断できるようにする
      session.user.id = user.id;
      session.user.role = user.role;
      return session;
    },
  },
});