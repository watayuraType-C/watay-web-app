/**
 * trifecta の画面・Server Action・API で共通の、ログインと機能の権限の確認。
 * ログインの確認は、`proxy.ts` のCookie判定だけに頼らず、ここで `auth()` を呼んで行う。
 */
import { redirect } from "next/navigation";
import type { Session } from "next-auth";
import { auth } from "@/auth";
import { getFeatureRole } from "@/features/access";
import { TRIFECTA } from "@/features/registry";

/** 確認の結果。使える場合はユーザー、使えない場合はその理由。 */
export type TrifectaAccess =
  | { ok: true; user: Session["user"] }
  | { ok: false; reason: "unauthenticated" | "forbidden" };

/**
 * この機能を使えるかを確認する。API は、リダイレクトではなく、エラーの状態コードで返したいので、結果を返す形にしている。
 */
export async function getTrifectaAccess(): Promise<TrifectaAccess> {
  const session = await auth();
  if (!session?.user) {
    return { ok: false, reason: "unauthenticated" };
  }
  if ((await getFeatureRole(session.user, TRIFECTA)) === null) {
    return { ok: false, reason: "forbidden" };
  }
  return { ok: true, user: session.user };
}

/**
 * この機能を使えるログイン中のユーザーを返す。
 * 使えない場合は、ログイン画面か、権限なしの画面へ送る(ページと Server Action 用)。
 */
export async function requireTrifectaUser() {
  const access = await getTrifectaAccess();
  if (!access.ok) {
    redirect(access.reason === "unauthenticated" ? "/login" : "/trifecta/none");
  }
  return access.user;
}
