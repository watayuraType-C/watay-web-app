/**
 * 管理画面のページと Server Action で共通の、Admin かどうかの確認。
 */
import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";

/**
 * ログイン中の Admin を返す。
 * Admin でない人には、管理画面があること自体を見せないように、404(ページなし)にする。
 */
export async function requireAdmin() {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }
  if (session.user.role !== "ADMIN") {
    notFound();
  }
  return session.user;
}
