/**
 * 導入動画の画面(`/otoshidama2027/intro`)。ニュース速報の形で、事件の始まりを伝える。
 */
import Link from "next/link";
import { requireOtoshidamaRole } from "@/features/otoshidama2027/require-user";
import { INTRO_VIDEO_ID } from "@/features/otoshidama2027/videos";
import { Guide } from "../_components/guide";
import { PRIMARY_BUTTON, Screen } from "../_components/screen";
import { Video } from "../_components/video";

/** 画面の下を流れる、速報の文。 */
const HEADLINES =
  "【速報】お年玉、金庫から消える ◆ 犯人はサングラスの悪いクマか ◆ じっちゃん「まさか、うちが…」 ◆ 3人の追跡チームに出動要請 ◆ ";

/** 導入動画と、map へ進むボタンを表示する。 */
export default async function IntroPage() {
  await requireOtoshidamaRole();

  return (
    <Screen sky={0}>
      <h1 className="sr-only">導入動画</h1>
      <section className="oto-in w-full max-w-3xl lg:max-w-[min(48rem,76svh)] overflow-hidden rounded-2xl border-4 border-amber-300 bg-black shadow-2xl shadow-black/60 [--i:1]">
        <p className="flex items-center justify-between bg-gradient-to-r from-red-700 to-red-500 px-4 py-2">
          <span className="oto-display text-xl sm:text-2xl">緊急ニュース</span>
          <span className="flex items-center gap-2 font-bold">
            <span className="size-3 animate-pulse rounded-full bg-white" />
            LIVE
          </span>
        </p>
        <Video id={INTRO_VIDEO_ID} title="導入動画" />
        <div aria-hidden="true" className="overflow-hidden bg-amber-300 py-2">
          {/* 同じ文を2回並べて半分だけ動かすと、切れ目なく流れ続ける */}
          <p className="w-max animate-[oto-marquee_24s_linear_infinite] text-lg font-black whitespace-nowrap text-red-950">
            {HEADLINES}
            {HEADLINES}
          </p>
        </div>
      </section>
      <Guide text="クマは、まだ遠くへは行っていません。手がかりを追って、お年玉を取り返してください!" />
      <Link
        href="/otoshidama2027/map"
        className={`${PRIMARY_BUTTON} oto-pulse`}
      >
        追跡マップへ
      </Link>
    </Screen>
  );
}
