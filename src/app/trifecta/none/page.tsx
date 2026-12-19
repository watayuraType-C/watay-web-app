/**
 * trifecta を使う権限がない人向けの画面(`/trifecta/none`)。
 */
import Link from "next/link";
import { getTrifectaAccess } from "@/features/trifecta/require-trifecta-user";
import { redirect } from "next/navigation";
import { Screen } from "../_components/ui";

/**
 * 権限がないことと、管理者への問い合わせを案内する。
 */
export default async function TrifectaNoPermissionPage() {
  const access = await getTrifectaAccess();
  if (!access.ok && access.reason === "unauthenticated") {
    redirect("/login");
  }
  // 権限をもらった後に、この画面を開き直した場合は、入口へ送る
  if (access.ok) {
    redirect("/trifecta");
  }

  return (
    <Screen>
      <p className="tf-glass mt-24 rounded-2xl px-5 py-6 text-center leading-relaxed">
        trifecta を使用する権限がありません。
        <br />
        管理者に問い合わせてください。
      </p>
      <p className="mt-8 text-center">
        <Link href="/" className="text-tf-ink underline">
          トップページへ戻る
        </Link>
      </p>
    </Screen>
  );
}
