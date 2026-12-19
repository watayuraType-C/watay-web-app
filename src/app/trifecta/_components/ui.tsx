/**
 * trifecta の画面で共通の、外枠と、ボタンなどの見た目。
 * スマホの縦画面が前提なので、幅は最大480pxで中央に寄せる。PCでも崩れない。
 */
import type { ReactNode } from "react";

/**
 * 画面全体の外枠。OSの明るさ設定に左右されないよう、ゲーム用の暗い背景を、自前で指定する。
 */
export function Screen({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-slate-950 text-slate-100">
      <main className="mx-auto flex w-full max-w-[480px] flex-col px-4 pb-10">
        {children}
      </main>
    </div>
  );
}

/** 押しやすい大きさ(高さ48px)の、主なボタン。 */
export const PRIMARY_BUTTON =
  "min-h-12 w-full rounded-xl bg-amber-400 px-4 text-lg font-bold text-slate-950 hover:bg-amber-300 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400";

/** 主でない、ふちだけのボタン。 */
export const SECONDARY_BUTTON =
  "min-h-12 w-full rounded-xl border border-slate-500 px-4 font-bold hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40";

/** 入力欄。 */
export const INPUT =
  "min-h-12 w-full rounded-lg border border-slate-600 bg-slate-900 px-3 text-base text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none";

/** 操作の失敗を、画面に表示する。 */
export function ErrorMessage({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p
      role="alert"
      className="mt-3 rounded-lg bg-red-950 px-3 py-2 text-sm text-red-200"
    >
      {message}
    </p>
  );
}
