/**
 * 管理画面の、役割を選ぶプルダウン。選んだ瞬間に保存する。
 */
"use client";

import { useOptimistic, useState, useTransition } from "react";

/** プルダウンに必要な値。 */
type RoleSelectProps = {
  /** 画面の読み上げで、どの欄かがわかるようにする説明。 */
  label: string;
  /** 保存されている値。 */
  value: string;
  /** 選択肢。 */
  options: { value: string; label: string }[];
  /** 選んだ値を保存する Server Action。 */
  save: (role: string) => Promise<void>;
};

/**
 * 役割を選ぶと保存し、保存中と失敗を表示する。
 */
export function RoleSelect({ label, value, options, save }: RoleSelectProps) {
  // 保存が終わるまでは選んだ値を表示し、失敗したら、保存されている値に自動で戻る
  const [shownValue, setShownValue] = useOptimistic(value);
  const [isSaving, startSaving] = useTransition();
  const [hasError, setHasError] = useState(false);

  return (
    <div className="flex flex-col gap-1">
      <select
        aria-label={label}
        value={shownValue}
        disabled={isSaving}
        onChange={(event) => {
          const next = event.target.value;
          startSaving(async () => {
            setShownValue(next);
            setHasError(false);
            try {
              await save(next);
            } catch {
              setHasError(true);
            }
          });
        }}
        className="rounded-md border border-gray-400 bg-background px-2 py-1"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {hasError && (
        <span role="alert" className="text-sm text-red-600">
          保存できませんでした
        </span>
      )}
    </div>
  );
}
