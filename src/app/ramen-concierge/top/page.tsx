/**
 * ラーメンコンシェルジュの入口(`/ramen-concierge/top`)。
 * 上にヘッダー。スマホは縦に、PCは左に案内・右にキャラクターを並べる。
 */
import Image from "next/image";
import Link from "next/link";
import { RAMEN_CONCIERGE } from "@/features/registry";
import { requireRamenUser } from "@/features/ramen/require-ramen-user";
import { LOGO_IMAGE } from "../_components/images";
import { Backdrop, Character } from "../_components/scene";
import { SiteHeader } from "../_components/site-header";

/** 「登録する」「探す」の大きいボタンの、共通の見た目。 */
const MAIN_BUTTON_CLASS =
  "flex flex-1 flex-col gap-1 rounded-2xl px-6 py-4 text-slate-950 shadow-xl transition-transform hover:-translate-y-0.5 lg:flex-none lg:py-5";

/**
 * 登録と検索の入口を表示する。
 */
export default async function RamenConciergeTopPage() {
  await requireRamenUser();

  return (
    <main className="relative flex h-dvh min-h-[560px] flex-col overflow-hidden bg-slate-950 text-white">
      <Backdrop />
      <SiteHeader />

      <div className="relative flex min-h-0 flex-1 flex-col lg:flex-row lg:justify-center lg:gap-8 lg:px-16">
        {/* 案内。スマホでは上に並べ、残りの高さをすべてキャラクターに使う */}
        <div className="relative z-10 flex flex-col items-center gap-3 px-4 pt-3 lg:w-[460px] lg:items-stretch lg:gap-5 lg:self-center lg:p-0">
          {/* 題字の画像は飾りなので、読み上げ用の見出しを、すぐ下に置く */}
          <Image
            src={LOGO_IMAGE}
            alt=""
            width={240}
            height={121}
            unoptimized
            loading="eager"
            className="w-44 drop-shadow-xl sm:w-56 lg:w-[26rem]"
          />
          <h1 className="text-center text-base font-bold lg:text-left lg:text-2xl">
            <span className="sr-only">{RAMEN_CONCIERGE.name}へようこそ。</span>
            あなたの舌に合う一杯を、
            <br className="lg:hidden" />
            いっしょに見つけよう
          </h1>
          <div className="flex w-full gap-3 lg:flex-col">
            <Link
              href="/ramen-concierge/register"
              className={`${MAIN_BUTTON_CLASS} bg-yellow-300 hover:bg-yellow-200`}
            >
              <span className="text-xl font-bold">登録する</span>
              <span className="text-xs">食べた一杯を記録</span>
            </Link>
            <Link
              href="/ramen-concierge/search"
              className={`${MAIN_BUTTON_CLASS} bg-orange-500 hover:bg-orange-400`}
            >
              <span className="text-xl font-bold">探す</span>
              <span className="text-xs">好みに合う店を提案</span>
            </Link>
          </div>
        </div>

        {/* キャラクター。イラストは腰から下がないので、切れた面が見えないように、
            画面の一番下にぴったり付ける(下に余白や他の部品を置かない)。PCでは、頭を少しヘッダーに重ねて大きく見せる。入口では、手を振るポーズであいさつする */}
        <div className="pointer-events-none relative min-h-0 flex-1 lg:z-40 lg:-mt-10 lg:w-[48%] lg:flex-none lg:self-stretch">
          <Character mood="happy" />
        </div>
      </div>
    </main>
  );
}
