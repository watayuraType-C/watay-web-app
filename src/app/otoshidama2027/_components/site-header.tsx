/**
 * お年玉企画2027 の全画面に共通のヘッダー。ロゴ(この企画のトップへ)、map、アプリ全体のトップへのリンクを並べる。
 * いま map を開いているかを示すために、URL を調べる必要があり、クライアントコンポーネントにしている。
 */
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** ぽち袋を描いた、ロゴの絵。 */
function PochiBukuro() {
  return (
    <svg viewBox="0 0 32 40" aria-hidden="true" className="h-9 w-auto shrink-0">
      <rect x="1" y="1" width="30" height="38" rx="4" fill="#dc2626" />
      {/* 袋の折り返し */}
      <path
        d="M1 5a4 4 0 0 1 4-4h22a4 4 0 0 1 4 4v5L16 17 1 10Z"
        fill="#fca5a5"
      />
      <circle cx="16" cy="26" r="9" fill="#fcd34d" />
      <text
        x="16"
        y="30"
        textAnchor="middle"
        fontSize="11"
        fontWeight="900"
        fill="#7f1d1d"
      >
        玉
      </text>
    </svg>
  );
}

/** ヘッダーを表示する。 */
export function SiteHeader() {
  const onMap = usePathname() === "/otoshidama2027/map";

  return (
    // ノッチ(切り欠き)を避ける余白つき
    <header className="relative z-30 border-b-2 border-amber-400 bg-gradient-to-r from-[#3a0711] via-[#7a101c] to-[#3a0711] pt-[env(safe-area-inset-top)] text-amber-50 shadow-lg shadow-black/50">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-2 px-3">
        <Link
          href="/otoshidama2027"
          aria-label="お年玉企画2027のトップへ"
          className="flex items-center gap-2"
        >
          <PochiBukuro />
          <span className="leading-none font-black">
            <span className="block text-sm text-amber-50">お年玉企画</span>
            <span className="oto-display block text-xl tracking-widest text-amber-300">
              2027
            </span>
          </span>
        </Link>
        <nav aria-label="画面の移動" className="flex items-center gap-2">
          <Link
            href="/otoshidama2027/map"
            aria-current={onMap ? "page" : undefined}
            className="flex min-h-10 items-center rounded-full border border-amber-300/60 px-4 font-bold aria-[current=page]:bg-amber-300 aria-[current=page]:text-red-950"
          >
            Map
          </Link>
          {/* 企画の外に出るリンクなので、絵だけで小さく置く */}
          <Link
            href="/"
            aria-label="watay web app のトップページへ"
            title="watay web app のトップページへ"
            className="grid size-10 place-items-center rounded-full border border-white/20 text-lg text-white/80 hover:bg-white/10"
          >
            <span aria-hidden="true">⌂</span>
          </Link>
        </nav>
      </div>
    </header>
  );
}
