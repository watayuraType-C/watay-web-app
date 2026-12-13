/**
 * ラーメンコンシェルジュを使う権限がない人向けの画面(`/ramen-concierge/none`)。
 */
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { getFeatureRole } from "@/features/access";
import { RAMEN_CONCIERGE } from "@/features/registry";

/**
 * 権限がないことと、管理者への問い合わせを案内する。
 */
export default async function RamenConciergeNoPermissionPage() {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }
  // 権限をもらった後に、この画面を開き直した場合は、トップ画面へ送る
  if ((await getFeatureRole(session.user, RAMEN_CONCIERGE)) !== null) {
    redirect(RAMEN_CONCIERGE.path);
  }

  const name = session.user.name ?? session.user.email ?? "ユーザー";

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 px-4">
      <p className="text-center">
        {name}さんは{RAMEN_CONCIERGE.name}機能を使用する権限がありません。
        <br />
        管理者に問い合わせてください。
      </p>
      <Link href="/" className="underline">
        トップページへ戻る
      </Link>
    </main>
  );
}
