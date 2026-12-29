/**
 * trifecta の画面の外枠。共通の外枠に、trifecta のロゴを渡す。ボタンなどの見た目は、共通のものをそのまま使う。
 */
import type { ReactNode } from "react";
import { Screen as GameFrame, type Brand } from "@/components/game/ui";
import type { ThemeId } from "@/features/game/themes";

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
  mark: (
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
  ),
};

/** 画面全体の外枠。`theme` を省略すると、既定のモード(入口の画面など)。 */
export function Screen(props: { children: ReactNode; theme?: ThemeId }) {
  return <GameFrame brand={BRAND} {...props} />;
}
