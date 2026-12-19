/**
 * ゲームの状態を、2秒ごとにサーバーへ取りに行く(ポーリング)ためのフック。
 * 画面が非表示の間は取りに行かず、表示に戻ったら、すぐ取得する(無駄な通信と、DBへの書き込みを減らすため)。
 */
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import type { TableStateView } from "@/features/trifecta/state";

/** 取得の間隔(ミリ秒)。 */
const POLL_INTERVAL_MS = 2000;

/** 「接続が不安定です」と表示するまでの、連続の失敗回数。 */
const UNSTABLE_AFTER = 3;

/**
 * 状態を取得し続ける。
 * `refresh` は、操作の直後に、次の周期を待たずに取得したいときに使う。
 */
export function useTableState(tableId: string) {
  const router = useRouter();
  const [state, setState] = useState<TableStateView | null>(null);
  const [failures, setFailures] = useState(0);
  // 取得を、同時に何本も走らせないための目印
  const inFlight = useRef(false);

  const refresh = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    try {
      const response = await fetch(`/api/trifecta/tables/${tableId}/state`, {
        cache: "no-store",
      });
      if (response.status === 401 || response.status === 403) {
        // ログイン切れ・権限なし・メンバーでない場合は、入口へ戻す
        router.replace("/trifecta");
        return;
      }
      if (!response.ok) throw new Error(`status ${response.status}`);
      setState((await response.json()) as TableStateView);
      setFailures(0);
    } catch {
      // 画面は壊さず、次の周期で再試行する
      setFailures((count) => count + 1);
    } finally {
      inFlight.current = false;
    }
  }, [tableId, router]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let stopped = false;

    /** 表示中なら取得し、終わってから、次の周期を予約する(取得が遅れても、重ならない)。 */
    const loop = async () => {
      if (stopped) return;
      if (document.visibilityState === "visible") await refresh();
      if (!stopped) timer = setTimeout(loop, POLL_INTERVAL_MS);
    };
    /** 表示に戻ったら、待たずに、すぐ取得する。 */
    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      clearTimeout(timer);
      void loop();
    };

    void loop();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      stopped = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [refresh]);

  return { state, refresh, unstable: failures >= UNSTABLE_AFTER };
}
