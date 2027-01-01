/**
 * 主催者用の「クリア扱い」ボタン。詰まったときに、挑戦をチーム全体でクリアにして、先へ進める。
 */
"use client";

import { useState, useTransition } from "react";
import { forceClear } from "../actions";
import { SUB_BUTTON } from "./screen";

/** テレビの操作中に押し間違えても進まないように、確認を1回はさむ。 */
export function ForceClearButton({ no }: { no: number }) {
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();

  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className={SUB_BUTTON}
      >
        この挑戦をクリア扱いにする(主催者用)
      </button>
    );
  }
  return (
    <div className="oto-panel flex flex-wrap items-center justify-center gap-3 px-5 py-3 text-sm">
      <p>全員クリアにして、先へ進めます。よろしいですか?</p>
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            await forceClear(no);
            setConfirming(false);
          })
        }
        className="rounded-full bg-white px-4 py-2 font-bold text-red-900 disabled:opacity-60"
      >
        クリアにする
      </button>
      <button
        type="button"
        onClick={() => setConfirming(false)}
        className={SUB_BUTTON}
      >
        やめる
      </button>
    </div>
  );
}
