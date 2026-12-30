/**
 * おしまいの画面(`/otoshidama2027/goal`)。お年玉は、この画面を見ながら手で渡す。
 */
import Link from "next/link";
import { redirect } from "next/navigation";
import { isAllCleared } from "@/features/otoshidama2027/challenges";
import { getClearedSet } from "@/features/otoshidama2027/repository";
import { requireOtoshidamaRole } from "@/features/otoshidama2027/require-user";
import { Screen } from "../_components/screen";

/** 全部の挑戦をクリアした人に、お年玉の受け取りを案内する。 */
export default async function GoalPage() {
  await requireOtoshidamaRole();
  if (!isAllCleared(await getClearedSet())) {
    redirect("/otoshidama2027/map");
  }

  return (
    <Screen>
      <p aria-hidden className="text-7xl">
        🧧
      </p>
      <h1 className="text-5xl font-black text-amber-300">おしまい</h1>
      <p className="text-xl leading-relaxed">
        お年玉確保、おめでとう!
        <br />
        お年玉を受け取ってください。
      </p>
      <Link href="/otoshidama2027/map" className="underline">
        map へ戻る
      </Link>
    </Screen>
  );
}
