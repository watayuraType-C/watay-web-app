/**
 * RANKITO の画面の外枠。共通の外枠に、RANKITO のロゴを渡す。
 */
import type { ReactNode } from "react";
import { Screen as GameFrame, type Brand } from "@/components/game/ui";
import type { ThemeId } from "@/features/game/themes";

/** RANKITO のロゴ。印は、小さい順に並んだ3本の棒と、上向きの矢印。色は、モードの明るい色。 */
const BRAND: Brand = {
  name: "RANKITO",
  href: "/rankito",
  mark: (
    <svg aria-hidden viewBox="0 0 24 24" className="h-6 w-6" fill="none">
      <rect
        x="1"
        y="17"
        width="6"
        height="6"
        rx="1.5"
        fill="var(--tf-k3)"
        opacity="0.75"
      />
      <rect
        x="9"
        y="13"
        width="6"
        height="10"
        rx="1.5"
        fill="var(--tf-k2)"
        opacity="0.85"
      />
      <rect x="17" y="9" width="6" height="14" rx="1.5" fill="var(--tf-k1)" />
      {/* 棒の上を、右上へ伸びる矢印 */}
      <path
        d="M2 12 L14 3.5 M9 2.5 H15 V8"
        stroke="white"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
};

/** 画面全体の外枠。`theme` を省略すると、既定のモード(入口の画面など)。 */
export function Screen(props: { children: ReactNode; theme?: ThemeId }) {
  return <GameFrame brand={BRAND} {...props} />;
}
