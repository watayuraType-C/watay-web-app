/**
 * カラーモードを選ぶ部品。色見本を並べる。
 */
"use client";

import type { ReactNode } from "react";

/** 選べるモード。 */
export type ThemeOption<Id extends string> = {
  id: Id;
  name: string;
  /** 色見本。枠いっぱいに広がる要素にする。 */
  swatch: ReactNode;
};

/**
 * 色見本の一覧を表示する。選ぶと `onChange` で知らせる(選んだモードは、呼び出し側が持つ)。
 * 見本の色は、いまの画面のモードではなく、そのモード自身の色で描く。
 */
export function ThemePicker<Id extends string>({
  options,
  value,
  onChange,
}: {
  options: readonly ThemeOption<Id>[];
  value: Id;
  onChange: (theme: Id) => void;
}) {
  return (
    <div>
      <div
        role="radiogroup"
        aria-label="カラーモード"
        className="grid grid-cols-5 gap-2"
      >
        {options.map(({ id, name, swatch }) => {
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
              <span
                aria-hidden
                className="relative block h-9 w-full overflow-hidden rounded-lg border border-black/10"
              >
                {swatch}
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
          onChange(options[Math.floor(Math.random() * options.length)].id)
        }
        className="mt-2 min-h-11 rounded-lg px-2 text-sm text-tf-ink underline"
      >
        おまかせ(ランダム)
      </button>
    </div>
  );
}
