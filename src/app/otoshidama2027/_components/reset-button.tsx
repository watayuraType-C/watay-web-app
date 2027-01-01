/**
 * 主催者用の、進捗リセットボタン。
 */
"use client";

import { useState, useTransition } from "react";
import { resetProgress } from "../actions";
import { SUB_BUTTON } from "./screen";

/** 押し間違いで進捗が消えないように、確認を1回はさんでから、リセットする。 */
export function ResetButton() {
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();

  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className={SUB_BUTTON}
      >
        進捗リセット(主催者用)
      </button>
    );
  }
  return (
    <div className="oto-panel flex flex-col items-center gap-3 px-5 py-4 text-sm">
      <p>クリアの記録をすべて消します。よろしいですか?</p>
      <div className="flex gap-3">
        <button
          type="button"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              await resetProgress();
              setConfirming(false);
            })
          }
          className="rounded-full bg-white px-4 py-2 font-bold text-red-900 disabled:opacity-60"
        >
          リセットする
        </button>
        <button
          type="button"
          onClick={() => setConfirming(false)}
          className="rounded-full border border-amber-200/60 px-4 py-2"
        >
          やめる
        </button>
      </div>
    </div>
  );
}
