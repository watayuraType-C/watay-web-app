/**
 * 難易度を選ぶボタンの並び。挑戦2と、1人用の画面で使う。
 */
"use client";

/** `levels` のキーと名前を並べ、選んでいるものを金色にする。 */
export function LevelPicker<Key extends string>({
  levels,
  value,
  onChange,
}: {
  levels: Readonly<Record<Key, { label: string }>>;
  value: Key;
  onChange: (key: Key) => void;
}) {
  return (
    <div className="flex flex-wrap justify-center gap-2 text-sm">
      {(Object.keys(levels) as Key[]).map((key) => (
        <button
          key={key}
          type="button"
          aria-pressed={key === value}
          onClick={() => onChange(key)}
          className="rounded-full border border-amber-200/60 bg-black/40 px-3 py-2 aria-pressed:bg-amber-300 aria-pressed:font-bold aria-pressed:text-red-950"
        >
          {levels[key].label}
        </button>
      ))}
    </div>
  );
}
