/**
 * お年玉企画2027 の画面と Server Action で共通の、ログインと役割の確認。
 * ログインの確認は、`proxy.ts` のCookie判定だけに頼らず、ここで `auth()` を呼んで行う。
 */
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { getFeatureRole } from "@/features/access";
import { OTOSHIDAMA2027 } from "@/features/registry";

/** 主催者の役割の名前。進捗リセットは、この役割だけが使える。 */
export const HOST_ROLE = "admin";

/**
 * この機能を使えるログイン中のユーザーの役割を返す。
 * 使えない場合は、ログイン画面か、権限なしの画面へ送る。
 */
export async function requireOtoshidamaRole(): Promise<string> {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }
  const role = await getFeatureRole(session.user, OTOSHIDAMA2027);
  if (role === null) {
    redirect("/otoshidama2027/none");
  }
  return role;
}
