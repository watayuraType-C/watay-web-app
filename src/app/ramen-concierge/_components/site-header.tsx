/**
 * ラーメンコンシェルジュの全画面に共通のヘッダー。題字と、各画面へのリンクを並べる。
 * いま開いている画面を目立たせるために、URL を調べる必要があり、クライアントコンポーネントにしている。
 */
"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { RAMEN_CONCIERGE } from "@/features/registry";
import { LOGO_IMAGE } from "./images";

/** ヘッダーに並べる、各画面へのリンク。`short` は、狭いスマホでの短い表示。 */
const NAV_ITEMS = [
  { href: "/ramen-concierge/top", label: "トップ", short: "トップ" },
  { href: "/ramen-concierge/register", label: "登録", short: "登録" },
  { href: "/ramen-concierge/search", label: "探す", short: "探す" },
  { href: "/ramen-concierge/logs", label: "記録一覧", short: "一覧" },
] as const;

/**
 * 半透明のガラス風ヘッダーを表示する。左に題字、右に画面へのリンクを置く。
 */
export function SiteHeader() {
  const pathname = usePathname();

  return (
    // ノッチ(切り欠き)を避ける余白つき。下の細い線は、ヘッダーと本文の境目のアクセント
    <header className="relative z-30 shrink-0 border-b border-white/10 bg-slate-950/55 pt-[env(safe-area-inset-top)] backdrop-blur-xl">
      <div className="mx-auto flex h-14 max-w-screen-2xl items-center justify-between gap-2 px-3 sm:h-16 sm:px-6 lg:h-[72px] lg:px-8">
        <Link
          href="/ramen-concierge/top"
          aria-label={`${RAMEN_CONCIERGE.name}のトップへ`}
          className="shrink-0"
        >
          <Image
            src={LOGO_IMAGE}
            alt={RAMEN_CONCIERGE.name}
            width={240}
            height={121}
            unoptimized
            loading="eager"
            className="h-10 w-auto sm:h-12 lg:h-14"
          />
        </Link>

        <nav aria-label="画面の移動" className="flex items-center gap-1">
          {NAV_ITEMS.map((item) => {
            const isCurrent = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isCurrent ? "page" : undefined}
                className={`rounded-full px-2.5 py-2 text-sm font-bold transition-colors sm:px-4 ${
                  isCurrent
                    ? "bg-orange-500 text-slate-950 shadow-[0_0_16px_rgba(249,115,22,0.5)]"
                    : "text-white/80 hover:bg-white/10 hover:text-white"
                }`}
              >
                <span className="sm:hidden">{item.short}</span>
                <span className="hidden sm:inline">{item.label}</span>
              </Link>
            );
          })}
          {/* アプリ全体のトップページへ。ラーメンコンシェルジュの外に出るので、区切って小さく置く */}
          <Link
            href="/"
            aria-label="アプリのトップページへ"
            title="アプリのトップページへ"
            className="ml-1 grid size-9 place-items-center rounded-full border border-white/15 text-white/80 hover:bg-white/10 hover:text-white"
          >
            <span aria-hidden>⌂</span>
          </Link>
        </nav>
      </div>
      {/* ヘッダーの下端を飾る、橙から黄色への細い光の線 */}
      <div
        aria-hidden
        className="absolute inset-x-0 -bottom-px h-px bg-gradient-to-r from-transparent via-orange-400/80 to-transparent"
      />
    </header>
  );
}
