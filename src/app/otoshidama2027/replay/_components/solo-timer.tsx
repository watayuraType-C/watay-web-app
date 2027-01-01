/**
 * 1人用の、ジャストタイムストップ(挑戦4)。時間は端末の中だけで測り、記録しない。
 */
"use client";

import { useEffect, useRef, useState } from "react";
import {
  DIFFICULTIES,
  type Difficulty,
  formatSeconds,
  roundToCentiseconds,
  TARGET_SEC,
  VISIBLE_MS,
} from "@/features/otoshidama2027/timer";
import { celebrate, vibrate } from "../../_components/effects";
import { PRIMARY_BUTTON } from "../../_components/screen";

/** 狙いの秒数を、範囲の中から選ぶ。 */
function pickTarget(): number {
  const { min, max } = TARGET_SEC;
  return min + Math.floor(Math.random() * (max - min + 1));
}

/** 難易度の選択、時計、ボタンを表示する。 */
export function SoloTimer() {
  const [level, setLevel] = useState<Difficulty>("middle");
  /** 狙いの秒数。最初のスタートまでは、まだ決めない。 */
  const [target, setTarget] = useState<number | null>(null);
  const [running, setRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [result, setResult] = useState<number | null>(null);
  const startRef = useRef(0);
  const { toleranceMs } = DIFFICULTIES[level];
  const success =
    result !== null &&
    target !== null &&
    Math.abs(result - target * 1000) <= toleranceMs;

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(
      () => setElapsed(performance.now() - startRef.current),
      30,
    );
    return () => clearInterval(timer);
  }, [running]);

  useEffect(() => {
    if (result === null) return;
    vibrate(success ? [60, 40, 60, 40, 200] : [400]);
    if (success) return celebrate(1500);
  }, [result, success]);

  /** 秒数を見せる → 測り始める → 止める → 次の秒数、の順に進める。 */
  const press = (time: number) => {
    if (target === null || result !== null) {
      setTarget(pickTarget());
      setResult(null);
      setElapsed(0);
    } else if (running) {
      setRunning(false);
      setResult(roundToCentiseconds(time - startRef.current));
    } else {
      startRef.current = time;
      setElapsed(0);
      setRunning(true);
    }
  };

  const clock =
    result !== null
      ? formatSeconds(result)
      : running && elapsed >= VISIBLE_MS
        ? "??.??"
        : formatSeconds(Math.max(elapsed, 0));

  return (
    <>
      <div className="flex items-center gap-2 text-sm">
        <span>難易度</span>
        {(Object.keys(DIFFICULTIES) as Difficulty[]).map((key) => (
          <button
            key={key}
            type="button"
            aria-pressed={key === level}
            // 測っている間や、結果が出た後に変えると、判定が変わってしまう
            disabled={running || result !== null}
            onClick={() => setLevel(key)}
            className="rounded-full border border-amber-200/60 px-4 py-2 disabled:opacity-60 aria-pressed:bg-amber-300 aria-pressed:font-bold aria-pressed:text-red-950"
          >
            {DIFFICULTIES[key].label}
          </button>
        ))}
      </div>
      <p className="oto-display text-2xl">
        <span className="oto-gold inline-block px-1 text-6xl">
          {target ?? "?"}
        </span>
        秒ぴったりで止めろ!
      </p>
      <p className="text-sm">誤差 ±{formatSeconds(toleranceMs)}秒まで</p>
      <div
        className={`flex size-48 items-center justify-center rounded-full border-[12px] bg-gradient-to-b from-slate-800 to-black ${
          result === null
            ? running
              ? "border-red-400"
              : "border-amber-300"
            : success
              ? "border-emerald-300"
              : "border-zinc-500"
        }`}
      >
        <span className="font-mono text-4xl font-black text-amber-200 tabular-nums">
          {clock}
        </span>
      </div>
      <p role="status" className="oto-display h-10 text-3xl">
        {result === null ? "" : success ? "解除成功!" : "失敗…"}
      </p>
      <button
        type="button"
        // 指を離した時ではなく、触れた瞬間の時刻を使う
        onPointerDown={(event) => press(event.timeStamp)}
        // キーボードで押した場合(クリック回数が0)だけ、こちらで受ける
        onClick={(event) => {
          if (event.detail === 0) press(event.timeStamp);
        }}
        className={`${PRIMARY_BUTTON} touch-manipulation py-6 text-2xl select-none`}
      >
        {running
          ? "ストップ"
          : target === null
            ? "秒数を決める"
            : result === null
              ? "スタート"
              : "もう一度"}
      </button>
    </>
  );
}
