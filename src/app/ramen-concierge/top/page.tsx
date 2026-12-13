/**
 * ラーメンコンシェルジュの入口(`/ramen-concierge/top`)。
 */
import Image from "next/image";
import Link from "next/link";
import { RAMEN_CONCIERGE } from "@/features/registry";
import { requireRamenUser } from "@/features/ramen/require-ramen-user";
import { TITLE_IMAGE } from "../_components/images";

/** 「登録する」「探す」の大きいボタンの、共通の見た目。 */
const MAIN_BUTTON_CLASS =
  "absolute bottom-[14%] w-64 rounded-2xl border-4 border-slate-950 py-5 text-center text-2xl font-bold text-slate-950 shadow-xl";

/** 右上と左上の、小さいリンクの共通の見た目。 */
const SUB_LINK_CLASS =
  "absolute top-6 rounded-full bg-slate-950/80 px-4 py-2 hover:bg-slate-800";

/**
 * 登録と検索の入口を表示する。
 */
export default async function RamenConciergeTopPage() {
  await requireRamenUser();

  return (
    <main className="relative h-dvh min-h-[640px] min-w-[1280px] overflow-hidden bg-slate-950 text-white">
      {/* 題字は画像に描かれているので、読み上げ用の見出しだけを置く */}
      <h1 className="sr-only">僕のラーメンコンシェルジュへようこそ</h1>
      <Image
        src={TITLE_IMAGE}
        alt={RAMEN_CONCIERGE.name}
        fill
        unoptimized
        loading="eager"
        className="object-cover object-top"
      />

      <Link href="/" className={`${SUB_LINK_CLASS} left-6`}>
        ← トップページへ戻る
      </Link>
      <Link
        href="/ramen-concierge/logs"
        className={`${SUB_LINK_CLASS} right-6`}
      >
        記録の管理
      </Link>

      {/* キャラクターが中央にいるので、ボタンは左右に分ける */}
      <Link
        href="/ramen-concierge/register"
        className={`${MAIN_BUTTON_CLASS} left-[10%] bg-yellow-300 hover:bg-yellow-200`}
      >
        登録する
      </Link>
      <Link
        href="/ramen-concierge/search"
        className={`${MAIN_BUTTON_CLASS} right-[10%] bg-orange-500 hover:bg-orange-400`}
      >
        探す
      </Link>
    </main>
  );
}
