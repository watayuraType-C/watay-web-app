/**
 * お年玉企画2027 の、全画面で共通の外枠と、ボタンの見た目。
 */
import type { ReactNode } from "react";

/** 主なボタン(金色)の見た目。子どもがスマホで押しやすいように、大きくする。 */
export const PRIMARY_BUTTON =
  "inline-block w-full max-w-xs rounded-full bg-amber-300 px-8 py-4 text-center text-xl font-black text-red-950 shadow-lg shadow-black/30 active:translate-y-0.5";

/** ヘッダーの下の残りの高さに、内容を中央に並べて表示する。 */
export function Screen({ children }: { children: ReactNode }) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 px-5 py-10 text-center text-amber-50">
      {children}
    </main>
  );
}
