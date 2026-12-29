/**
 * trifecta の画面の外枠。共通の外枠に、trifecta のロゴを渡す。ボタンなどの見た目は、共通のものをそのまま使う。
 */
import type { ReactNode } from "react";
import { Screen as GameFrame, type Brand } from "@/components/game/ui";
import { DEFAULT_THEME, type ThemeId } from "@/features/trifecta/themes";
import { Backdrop } from "./backdrop";
import { themeVars } from "./theme-styles";

export {
  CARD,
  ErrorMessage,
  INPUT,
  PRIMARY_BUTTON,
  SECONDARY_BUTTON,
  TEXTAREA,
} from "@/components/game/ui";

/** trifecta のロゴ。印は、表彰台(2位・1位・3位)をかたどった3本の棒。色は、モードの明るい色(紙吹雪と同じ)。 */
const BRAND: Brand = {
  name: "TRIFECTA",
  href: "/trifecta",
  logo: (
    <>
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
    </>
  ),
};

/** 画面全体の外枠。`theme` を省略すると、既定のモード(入口の画面など)。 */
export function Screen({
  theme = DEFAULT_THEME,
  children,
}: {
  theme?: ThemeId;
  children: ReactNode;
}) {
  return (
    <GameFrame
      brand={BRAND}
      vars={themeVars(theme)}
      backdrop={<Backdrop theme={theme} />}
    >
      {children}
    </GameFrame>
  );
}
