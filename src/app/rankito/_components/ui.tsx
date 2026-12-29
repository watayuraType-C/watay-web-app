/**
 * RANKITO の画面の外枠。共通の外枠に、RANKITO のロゴ・色・背景と、紙の質感を渡す。
 */
import type { ReactNode } from "react";
import { Screen as GameFrame, type Brand } from "@/components/game/ui";
import { DEFAULT_THEME, type ThemeId } from "@/features/rankito/themes";
import { Backdrop } from "./backdrop";
import { Logo } from "./logo";
import { themeVars } from "./theme-styles";

/** ヘッダーに出す、RANKITO のロゴ。 */
const BRAND: Brand = {
  name: "RANKITO",
  href: "/rankito",
  logo: <Logo size="small" />,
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
      skin="paper"
    >
      {children}
    </GameFrame>
  );
}
