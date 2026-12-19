/**
 * trifecta の画面で共通の、外枠と、ボタンなどの見た目。
 * スマホの縦画面が前提なので、幅は最大480pxで中央に寄せる。長文が読みやすいように、広い画面では640pxまで広げる。
 * 色は、カラーモードごとの CSS 変数(globals.css の `tf-*`)を使うので、モードを変えると、全部の部品の色が変わる。
 */
import Link from "next/link";
import type { ReactNode } from "react";
import { DEFAULT_THEME, type ThemeId } from "@/features/trifecta/themes";
import { Backdrop } from "./backdrop";
import { themeVars } from "./theme-styles";

/**
 * 画面全体の外枠。カラーモードの色を CSS 変数として渡し、背景の図形を後ろに描く。
 * `theme` を省略すると、既定のモード(入口の画面など)。
 */
export function Screen({
  children,
  theme = DEFAULT_THEME,
}: {
  children: ReactNode;
  theme?: ThemeId;
}) {
  return (
    <div
      style={themeVars(theme)}
      className="relative min-h-dvh overflow-x-clip bg-tf-bg text-tf-text"
    >
      <Backdrop theme={theme} />
      <SiteHeader />
      <main className="relative z-10 mx-auto flex w-full max-w-[480px] flex-col px-4 pb-12 sm:max-w-[640px]">
        {children}
      </main>
    </div>
  );
}

/**
 * trifecta の全画面に共通のヘッダー。左にロゴ(trifecta の入口へ)、右にアプリ全体のトップページへのリンクを置く。
 * どのカラーモードでも映えるように、背景は暗い色のバーにして、画面の端から端まで広げる。
 * ゲーム中は、このすぐ下に、テーブルの情報(テーブル名・管理者・人数)の枠が続く。
 */
function SiteHeader() {
  return (
    <header className="relative z-20 border-b border-white/10 bg-slate-950/85 pt-[env(safe-area-inset-top)] shadow-lg shadow-black/20 backdrop-blur-xl">
      <div className="mx-auto flex h-14 w-full max-w-[480px] items-center justify-between gap-3 px-4 sm:max-w-[640px]">
        <Link
          href="/trifecta"
          aria-label="TRIFECTA の入口へ"
          className="flex items-center gap-2"
        >
          {/* 表彰台(2位・1位・3位)をかたどった、3本の棒。ロゴの印。色は、モードの明るい色(紙吹雪と同じ) */}
          <svg aria-hidden viewBox="0 0 24 24" className="h-6 w-6" fill="none">
            <rect
              x="1"
              y="10"
              width="6.5"
              height="13"
              rx="1.5"
              fill="var(--tf-k2)"
              opacity="0.8"
            />
            <rect
              x="8.75"
              y="2"
              width="6.5"
              height="21"
              rx="1.5"
              fill="var(--tf-k1)"
            />
            <rect
              x="16.5"
              y="14"
              width="6.5"
              height="9"
              rx="1.5"
              fill="var(--tf-k3)"
              opacity="0.7"
            />
          </svg>
          {/* 暗い背景の上なので、白から、モードの明るい色へ変わる文字にする */}
          <span className="bg-linear-to-r from-white via-[var(--tf-k1)] to-white bg-clip-text text-2xl font-black tracking-[0.14em] text-transparent">
            TRIFECTA
          </span>
        </Link>
        {/* ラーメンコンシェルジュのヘッダーと同じく、アプリ全体のトップへ戻る出口を右に置く */}
        <Link
          href="/"
          aria-label="watay web app のトップページへ"
          className="flex min-h-9 items-center gap-1.5 rounded-full border border-white/15 px-3 text-xs font-bold text-white/80 transition hover:bg-white/10 hover:text-white"
        >
          <span aria-hidden>⌂</span>
          watay web app
        </Link>
      </div>
      {/* ヘッダーの下端を飾る、モードの色の細い光の線 */}
      <div
        aria-hidden
        className="absolute inset-x-0 -bottom-px h-px bg-linear-to-r from-transparent via-[var(--tf-k1)] to-transparent opacity-80"
      />
    </header>
  );
}

/** 押しやすい大きさ(高さ48px)の、主なボタン。 */
export const PRIMARY_BUTTON =
  "tf-primary min-h-12 w-full rounded-2xl px-4 text-lg font-bold disabled:cursor-not-allowed disabled:opacity-45";

/** 主でない、ガラス風のボタン。 */
export const SECONDARY_BUTTON =
  "tf-glass min-h-12 w-full rounded-2xl px-4 font-bold transition hover:bg-tf-surface2/70 disabled:cursor-not-allowed disabled:opacity-40";

/** 入力欄。 */
export const INPUT =
  "min-h-12 w-full rounded-xl border border-tf-line bg-tf-surface/85 px-3 text-base text-tf-text placeholder:text-tf-muted/70 focus:border-tf-accent focus:outline-none focus:ring-2 focus:ring-tf-accent/30";

/**
 * 長文を入れられる、複数行の入力欄。文字はやや小さくし、入力した量に合わせて高さが伸びる
 * (`field-sizing: content` に対応していないブラウザでは、`rows` の高さのまま、中でスクロールする)。
 */
export const TEXTAREA =
  "field-sizing-content max-h-80 min-h-12 w-full resize-none rounded-xl border border-tf-line bg-tf-surface/85 px-3 py-2 text-sm leading-relaxed text-tf-text placeholder:text-tf-muted/70 focus:border-tf-accent focus:outline-none focus:ring-2 focus:ring-tf-accent/30";

/** ガラス風のカード。 */
export const CARD = "tf-glass rounded-2xl";

/** 操作の失敗を、画面に表示する。 */
export function ErrorMessage({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p
      role="alert"
      className="mt-3 rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-tf-text"
    >
      ⚠ {message}
    </p>
  );
}
