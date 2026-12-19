/**
 * カラーモードを選ぶ部品。10種類の色見本(背景の色と、図形の色が見える小さな見本)を並べる。
 */
"use client";

import { THEMES, THEME_IDS, type ThemeId } from "@/features/trifecta/themes";
import { THEME_STYLES } from "./theme-styles";

/**
 * 色見本の一覧を表示する。選ぶと `onChange` で知らせる(選んだモードは、呼び出し側が持つ)。
 * 見本の色は、いまの画面のモードではなく、そのモード自身の色で描く。
 */
export function ThemePicker({
  value,
  onChange,
}: {
  value: ThemeId;
  onChange: (theme: ThemeId) => void;
}) {
  return (
    <div>
      <div
        role="radiogroup"
        aria-label="カラーモード"
        className="grid grid-cols-5 gap-2"
      >
        {THEMES.map(({ id, name }) => {
          const { colors } = THEME_STYLES[id];
          const selected = id === value;
          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-label={name}
              onClick={() => onChange(id)}
              className={`group flex min-h-16 flex-col items-center gap-1 rounded-xl p-1 transition ${
                selected
                  ? "ring-2 ring-tf-accent ring-offset-2 ring-offset-tf-surface"
                  : "hover:bg-tf-surface2/60"
              }`}
            >
              {/* 見本。背景の色の上に、図形の色を重ねる */}
              <span
                aria-hidden
                className="relative block h-9 w-full overflow-hidden rounded-lg border border-black/10"
                style={{ background: colors.bg }}
              >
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
              <span className="w-full truncate text-center text-[10px] leading-tight text-tf-muted">
                {name}
              </span>
            </button>
          );
        })}
      </div>
      <button
        type="button"
        onClick={() =>
          onChange(THEME_IDS[Math.floor(Math.random() * THEME_IDS.length)])
        }
        className="mt-2 min-h-11 rounded-lg px-2 text-sm text-tf-ink underline"
      >
        おまかせ(ランダム)
      </button>
    </div>
  );
}
