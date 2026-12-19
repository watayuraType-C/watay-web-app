/**
 * trifecta の画面で共通の、外枠と、ボタンなどの見た目。
 * スマホの縦画面が前提なので、幅は最大480pxで中央に寄せる。長文が読みやすいように、広い画面では640pxまで広げる。
 * 色は、カラーモードごとの CSS 変数(globals.css の `tf-*`)を使うので、モードを変えると、全部の部品の色が変わる。
 */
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
      <main className="relative z-10 mx-auto flex w-full max-w-[480px] sm:max-w-[640px] flex-col px-4 pb-12">
        {children}
      </main>
    </div>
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
