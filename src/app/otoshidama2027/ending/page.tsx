/**
 * エンディング動画の画面(`/otoshidama2027/ending`)。
 */
import Link from "next/link";
import { redirect } from "next/navigation";
import { isAllCleared } from "@/features/otoshidama2027/challenges";
import { getClearedSet } from "@/features/otoshidama2027/repository";
import { requireOtoshidamaRole } from "@/features/otoshidama2027/require-user";
import { ENDING_VIDEO_ID } from "@/features/otoshidama2027/videos";
import { PRIMARY_BUTTON, Screen } from "../_components/screen";
import { Video } from "../_components/video";

/** 全部の挑戦をクリアした人に、エンディング動画を表示する。 */
export default async function EndingPage() {
  await requireOtoshidamaRole();
  if (!isAllCleared(await getClearedSet())) {
    redirect("/otoshidama2027/map");
  }

  return (
    <Screen>
      <Video id={ENDING_VIDEO_ID} title="エンディング動画" />
      <Link href="/otoshidama2027/goal" className={PRIMARY_BUTTON}>
        次へ
      </Link>
    </Screen>
  );
}
