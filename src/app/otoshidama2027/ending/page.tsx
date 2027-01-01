/**
 * エンディングの画面(`/otoshidama2027/ending`)。動画があれば動画を、なければ紙芝居を見せる。
 */
import Link from "next/link";
import { redirect } from "next/navigation";
import { isAllCleared } from "@/features/otoshidama2027/challenges";
import { getClearedSet } from "@/features/otoshidama2027/repository";
import { requireOtoshidamaRole } from "@/features/otoshidama2027/require-user";
import { ENDING_VIDEO_ID } from "@/features/otoshidama2027/videos";
import { EndingStory } from "../_components/ending-story";
import { PRIMARY_BUTTON, Screen } from "../_components/screen";
import { Video } from "../_components/video";

/** 全部の挑戦をクリアした人に、物語の結末を見せる。 */
export default async function EndingPage() {
  await requireOtoshidamaRole();
  if (!isAllCleared(await getClearedSet())) {
    redirect("/otoshidama2027/map");
  }

  return (
    <Screen sky={5}>
      <h1 className="text-4xl sm:text-5xl">
        <span className="oto-gold">エンディング</span>
      </h1>
      {ENDING_VIDEO_ID ? (
        <>
          <div className="w-full max-w-4xl lg:max-w-[min(56rem,105svh)] overflow-hidden rounded-2xl border-4 border-amber-300 shadow-2xl shadow-black/60">
            <Video id={ENDING_VIDEO_ID} title="エンディング動画" />
          </div>
          <Link
            href="/otoshidama2027/goal"
            className={`${PRIMARY_BUTTON} oto-pulse`}
          >
            初日の出を見に行く
          </Link>
        </>
      ) : (
        <EndingStory />
      )}
    </Screen>
  );
}
