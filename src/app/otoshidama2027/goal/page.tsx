/**
 * おしまいの画面(`/otoshidama2027/goal`)。ポチ袋を開けて祝い、お年玉は、この画面を見ながら手で渡す。
 */
import { redirect } from "next/navigation";
import { isAllCleared } from "@/features/otoshidama2027/challenges";
import { getClearedSet } from "@/features/otoshidama2027/repository";
import {
  HOST_ROLE,
  requireOtoshidamaRole,
} from "@/features/otoshidama2027/require-user";
import { PochiOpen } from "../_components/pochi-open";
import { Screen } from "../_components/screen";

/** 全部の挑戦をクリアした人に、お年玉の受け取りを案内する。 */
export default async function GoalPage() {
  const role = await requireOtoshidamaRole();
  if (!isAllCleared(await getClearedSet())) {
    redirect("/otoshidama2027/map");
  }

  return (
    <Screen sky="sunrise">
      <PochiOpen isHost={role === HOST_ROLE} />
    </Screen>
  );
}
