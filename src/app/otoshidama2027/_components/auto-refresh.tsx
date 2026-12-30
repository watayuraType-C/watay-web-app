/**
 * 他の端末のクリアやリセットを反映するために、画面を定期的に取り直す部品。
 */
"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** 取り直す間隔(ミリ秒)。 */
const INTERVAL_MS = 2000;

/** 画面が表示されている間だけ、サーバーの最新の状態で描き直す。何も表示しない。 */
export function AutoRefresh() {
  const router = useRouter();

  useEffect(() => {
    const timer = setInterval(() => {
      // 裏に回った画面は取り直さない(無駄な通信と、DBの読み込みを減らすため)
      if (document.visibilityState === "visible") router.refresh();
    }, INTERVAL_MS);
    return () => clearInterval(timer);
  }, [router]);

  return null;
}
