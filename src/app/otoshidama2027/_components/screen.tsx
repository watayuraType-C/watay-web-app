/**
 * お年玉企画2027 の、全画面で共通の外枠と、ボタンの見た目。
 */
import type { ReactNode } from "react";
import { Backdrop, type Sky } from "./backdrop";

/** 主なボタン(金色)の見た目。子どもがスマホで押しやすいように、大きくする。 */
export const PRIMARY_BUTTON = "oto-btn w-full max-w-xs";

/** 主催者用など、目立たせないボタンの見た目。 */
export const SUB_BUTTON =
  "rounded-full border border-amber-200/60 bg-black/40 px-4 py-2 text-sm text-amber-50 disabled:opacity-60";

/** ヘッダーの下の残りの高さに、内容を中央に並べて表示する。 */
export function Screen({
  children,
  sky,
  compact = false,
}: {
  children: ReactNode;
  /** 背景の場面。 */
  sky: Sky;
  /** 余白を詰める。スクロールせずに、ボタンまで収めたい画面で使う。 */
  compact?: boolean;
}) {
  return (
    <main
      className={`relative flex flex-1 flex-col items-center justify-center px-4 text-center text-amber-50 ${compact ? "gap-3 py-3" : "gap-6 py-8 lg:gap-4 lg:py-4"}`}
    >
      <Backdrop sky={sky} />
      {children}
    </main>
  );
}
