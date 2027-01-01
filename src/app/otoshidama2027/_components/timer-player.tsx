/**
 * 挑戦4の参加者の画面。時計を1つ表示して、自分でスタートとストップを押す。
 */
"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import {
  formatSeconds,
  roundToCentiseconds,
  type SeatState,
  seatStatus,
  VISIBLE_MS,
} from "@/features/otoshidama2027/timer";
import { startTimer, stopTimer } from "../actions";
import { celebrate, vibrate } from "./effects";
import { PRIMARY_BUTTON } from "./screen";

/**
 * 時計と、スタート・ストップのボタンを表示する。
 * 時間は端末の中で測る(通信の遅れが、結果に入らないようにするため)。
 */
export function TimerPlayer({ state }: { state: SeatState }) {
  /** スタートを押した時刻。押した瞬間の時刻を使い、画面の描き直しの遅れを入れない。 */
  const startRef = useRef<number | null>(null);
  const [running, setRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [result, setResult] = useState<number | null>(null);
  const [sendFailed, setSendFailed] = useState(false);
  const [, startTransition] = useTransition();
  // 開いた時点で挑戦中なら、途中で画面を開き直している
  const [reopened] = useState(
    () => state.startedAt !== null && state.stoppedMs === null,
  );

  // 開き直して測り直すズルを防ぐため、失敗(0秒)として記録する
  useEffect(() => {
    if (reopened) void stopTimer(state.roundId, 0);
  }, [reopened, state.roundId]);

  useEffect(() => {
    if (!running) return;
    let frame = 0;
    const tick = () => {
      if (startRef.current !== null) {
        setElapsed(performance.now() - startRef.current);
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [running]);

  /** 止めた時間を送る。通信に失敗したら、送り直せるようにする。 */
  const send = (ms: number) => {
    setSendFailed(false);
    startTransition(async () => {
      try {
        await stopTimer(state.roundId, ms);
      } catch {
        setSendFailed(true);
      }
    });
  };

  /** ボタンを押した時刻を受け取り、スタートかストップをする。 */
  const press = (time: number) => {
    if (startRef.current === null) {
      startRef.current = time;
      setElapsed(0);
      setRunning(true);
      startTransition(async () => {
        // ほかの端末で挑戦済みだった場合などは、取り消す
        const started = await startTimer(state.roundId).catch(() => false);
        if (!started) {
          startRef.current = null;
          setRunning(false);
          setResult(null);
        }
      });
    } else if (running) {
      const ms = roundToCentiseconds(time - startRef.current);
      setRunning(false);
      setResult(ms);
      send(ms);
    }
  };

  const stoppedMs = state.stoppedMs ?? result;
  const status = seatStatus({ ...state, stoppedMs });
  const finished = status === "success" || status === "failed";
  const isSuccess = status === "success";
  /** 数字が隠れて、自分の感覚だけで数える時間。 */
  const hidden = running && elapsed >= VISIBLE_MS;

  useEffect(() => {
    if (!finished) return;
    vibrate(isSuccess ? [60, 40, 60, 40, 200] : [400]);
    if (isSuccess) return celebrate(1500);
  }, [finished, isSuccess]);

  let clock = formatSeconds(0);
  if (stoppedMs !== null) clock = formatSeconds(stoppedMs);
  else if (running) {
    clock = elapsed < VISIBLE_MS ? formatSeconds(elapsed) : "??.??";
  }

  return (
    <div className="flex w-full flex-col items-center gap-4">
      <p className="oto-display text-2xl">
        <span className="oto-gold inline-block px-1 text-6xl">
          {state.targetSec}
        </span>
        秒ぴったりで止めろ!
      </p>
      <p className="text-sm">
        誤差 ±{formatSeconds(state.toleranceMs)}秒まで。挑戦は1回だけ
      </p>
      <div className="relative flex size-52 items-center justify-center">
        {/* 時限ロックの輪。測っている間だけ、回って光る */}
        <span
          aria-hidden="true"
          className={`absolute inset-0 rounded-full border-[12px] border-dashed ${
            isSuccess
              ? "border-emerald-300 shadow-[0_0_70px_16px_rgb(52_211_153/0.8)]"
              : status === "failed"
                ? "border-zinc-500"
                : running
                  ? "animate-[oto-spin_3s_linear_infinite] border-red-400 shadow-[0_0_60px_12px_rgb(248_113_113/0.7)]"
                  : "border-amber-300 shadow-[0_0_40px_6px_rgb(252_211_77/0.5)]"
          }`}
        />
        <span className="absolute inset-4 rounded-full border-4 border-white/20 bg-gradient-to-b from-slate-800 to-black" />
        <span
          className={`relative font-mono text-4xl font-black tabular-nums [text-shadow:0_0_18px_currentColor] ${
            hidden ? "animate-pulse text-red-300" : "text-amber-200"
          }`}
        >
          {clock}
        </span>
      </div>
      {finished ? (
        <p
          role="status"
          className={`oto-display text-5xl ${
            isSuccess
              ? "animate-[oto-stamp_0.5s_ease-in_both] rounded-xl border-4 border-emerald-200 bg-emerald-600 px-6 py-2"
              : "animate-[bear-shake_0.25s_linear_2] text-zinc-300"
          }`}
        >
          {isSuccess ? "解除成功!" : "失敗…"}
        </p>
      ) : (
        <button
          type="button"
          // 指を離した時ではなく、触れた瞬間の時刻を使う
          onPointerDown={(event) => press(event.timeStamp)}
          // キーボードで押した場合(クリック回数が0)だけ、こちらで受ける
          onClick={(event) => {
            if (event.detail === 0) press(event.timeStamp);
          }}
          disabled={!running && state.startedAt !== null}
          className={`${PRIMARY_BUTTON} touch-manipulation py-7 text-3xl select-none ${running ? "" : "oto-pulse"}`}
        >
          {running ? "ストップ" : "スタート"}
        </button>
      )}
      {sendFailed && result !== null && (
        <button
          type="button"
          onClick={() => send(result)}
          className="underline"
        >
          結果を送れませんでした。もう一度送る
        </button>
      )}
    </div>
  );
}
