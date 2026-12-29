/**
 * Server Action を呼ぶときの、「実行中」と「失敗のメッセージ」を管理するフック。
 * 成功したら、すぐ状態を取り直して、画面に反映する。
 */
import { useState } from "react";
import type { ActionResult } from "@/features/game/action-result";

/**
 * `run` に、Server Action を呼ぶ関数を渡すと、実行中の表示と、失敗の表示を管理する。
 * 成功したかどうかを、真偽で返す。
 */
export function useAction(refresh: () => Promise<void>) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run<T>(
    call: () => Promise<ActionResult<T>>,
  ): Promise<boolean> {
    setBusy(true);
    setError(null);
    try {
      const result = await call();
      if (!result.ok) {
        setError(result.error);
        return false;
      }
      await refresh();
      return true;
    } catch {
      setError("通信に失敗しました。もう一度お試しください");
      return false;
    } finally {
      setBusy(false);
    }
  }

  return { busy, error, run };
}
