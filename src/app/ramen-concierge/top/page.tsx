/**
 * ラーメンコンシェルジュのトップ画面(`/ramen-concierge/top`)。
 */
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { getFeatureRole } from "@/features/access";
import { RAMEN_CONCIERGE } from "@/features/registry";

/**
 * 権限のあるユーザーに、ようこそのメッセージを表示する。
 * 権限が無ければ、権限なしの画面へ送る。
 */
export default async function RamenConciergeTopPage() {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }
  if ((await getFeatureRole(session.user, RAMEN_CONCIERGE)) === null) {
    redirect("/ramen-concierge/none");
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 px-4">
      <h1 className="text-center text-2xl font-bold">
        僕のラーメンコンシェルジュへようこそ
      </h1>
      <Link href="/" className="underline">
        トップページへ戻る
      </Link>
    </main>
  );
}
