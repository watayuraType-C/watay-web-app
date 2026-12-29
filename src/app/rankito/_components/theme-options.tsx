/**
 * 出題フォームで選ぶ、カラーモードの色見本。いまの画面のモードではなく、そのモード自身の色と柄で描く。
 */
import type { ThemeOption } from "@/components/game/theme-picker";
import { THEMES, type ThemeId } from "@/features/rankito/themes";
import { THEME_STYLES } from "./theme-styles";

/** 色見本。台の柄の上に、小さなカードを1枚置く。 */
function Swatch({ id }: { id: ThemeId }) {
  const { colors, suit, pattern } = THEME_STYLES[id];
  return (
    <span
      className="absolute inset-0"
      style={{ backgroundColor: colors.bg, ...pattern }}
    >
      <span
        className="absolute top-1/2 left-1/2 flex h-7 w-5 -translate-1/2 rotate-6 items-center justify-center rounded-[4px] border border-[#2a211c] bg-[#fffaf0] text-xs"
        style={{ color: suit }}
      >
        ◆
      </span>
    </span>
  );
}

/** 選べるモードの一覧。 */
export const THEME_OPTIONS: readonly ThemeOption<ThemeId>[] = THEMES.map(
  ({ id, name }) => ({ id, name, swatch: <Swatch id={id} /> }),
);
