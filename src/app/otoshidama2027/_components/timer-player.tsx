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

  let clock = formatSeconds(0);
  if (stoppedMs !== null) clock = formatSeconds(stoppedMs);
  else if (running) {
    clock = elapsed < VISIBLE_MS ? formatSeconds(elapsed) : "??.??";
  }

  return (
    <div className="flex w-full flex-col items-center gap-6">
      <p className="text-2xl font-bold">
        <span className="text-5xl font-black text-amber-300">
          {state.targetSec}
        </span>
        秒ぴったりで止めろ!
      </p>
      <p className="text-sm">
        誤差 ±{formatSeconds(state.toleranceMs)}秒まで。挑戦は1回だけ
      </p>
      <p className="w-full max-w-xs rounded-3xl bg-black/50 py-8 font-mono text-6xl font-black tabular-nums">
        {clock}
      </p>
      {finished ? (
        <p role="status" className="text-3xl font-black">
          {status === "success" ? "成功!" : "失敗…"}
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
          className={`${PRIMARY_BUTTON} touch-manipulation py-8 select-none disabled:opacity-60`}
        >
          {running ? "ストップ" : "スタート"}
        </button>
      )}
      {sendFailed && result !== null && (
        <button type="button" onClick={() => send(result)} className="underline">
          結果を送れませんでした。もう一度送る
        </button>
      )}
    </div>
  );
}
