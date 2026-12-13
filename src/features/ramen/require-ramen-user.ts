/**
 * ラーメンコンシェルジュの画面と Server Action で共通の、ログインと権限の確認。
 */
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { getFeatureRole } from "@/features/access";
import { RAMEN_CONCIERGE } from "@/features/registry";

/**
 * この機能を使えるログイン中のユーザーを返す。
 * 使えない場合は、ログイン画面か、権限なしの画面へ送る。
 */
export async function requireRamenUser() {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }
  if ((await getFeatureRole(session.user, RAMEN_CONCIERGE)) === null) {
    redirect("/ramen-concierge/none");
  }
  return session.user;
}
