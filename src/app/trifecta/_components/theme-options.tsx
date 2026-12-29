/**
 * 出題フォームで選ぶ、カラーモードの色見本。いまの画面のモードではなく、そのモード自身の色で描く。
 */
import type { ThemeOption } from "@/components/game/theme-picker";
import { THEMES, type ThemeId } from "@/features/trifecta/themes";
import { THEME_STYLES } from "./theme-styles";

/** 色見本。背景の色の上に、図形の色を重ねる。 */
function Swatch({ id }: { id: ThemeId }) {
  const { colors } = THEME_STYLES[id];
  return (
    <span className="absolute inset-0" style={{ background: colors.bg }}>
      <span
        className="absolute -top-2 -left-2 size-6 rounded-full"
        style={{
          background: `linear-gradient(135deg, ${colors.c1}, ${colors.c2})`,
        }}
      />
      <span
        className="absolute -right-1 -bottom-2 size-6 rotate-45 rounded-md"
        style={{
          background: `linear-gradient(135deg, ${colors.c3}, ${colors.c1})`,
        }}
      />
      <span
        className="absolute right-1.5 bottom-1.5 left-4 h-1.5 rounded-full"
        style={{ background: colors.accent }}
      />
    </span>
  );
}

/** 選べるモードの一覧。 */
export const THEME_OPTIONS: readonly ThemeOption<ThemeId>[] = THEMES.map(
  ({ id, name }) => ({ id, name, swatch: <Swatch id={id} /> }),
);
