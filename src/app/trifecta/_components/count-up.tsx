/**
 * 数を、0から目標までカウントアップして表示する(獲得点数の演出)。
 */
"use client";

import { useEffect, useState } from "react";

/** 終わりに向けて、だんだん遅くなる動き。最後の数が、じわっと決まる。 */
function easeOut(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

/**
 * `to` まで、`durationMs` かけて数える。`instant` なら、数えずに最初から `to` を表示する。
 */
export function CountUp({
  to,
  durationMs,
  instant,
}: {
  to: number;
  durationMs: number;
  instant: boolean;
}) {
  const [value, setValue] = useState(instant ? to : 0);

  useEffect(() => {
    if (instant) return;
    let frame = 0;
    const start = performance.now();
    // 画面の描画のタイミングごとに、経過時間から、表示する数を決める
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / durationMs);
      setValue(Math.round(to * easeOut(progress)));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [to, durationMs, instant]);

  return <>{value}</>;
}
