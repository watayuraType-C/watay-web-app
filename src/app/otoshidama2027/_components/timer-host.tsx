/**
 * 挑戦4の主催者の画面。3人の時計を横に並べて、状況の確認と、再挑戦などの操作をする。
 */
"use client";

import { useState, useTransition } from "react";
import {
  DIFFICULTIES,
  type Difficulty,
  formatSeconds,
  isSeat,
  type SeatState,
  seatStatus,
  type SeatStatus,
} from "@/features/otoshidama2027/timer";
import { changeDifficulty, forceTimerSuccess, retryTimer } from "../actions";
import { PRIMARY_BUTTON } from "./screen";

/** 状況ごとの、表示する言葉と色。 */
const STATUS_VIEW: Record<SeatStatus, { label: string; color: string }> = {
  waiting: { label: "未スタート", color: "border-amber-300/50 bg-black/50" },
  running: {
    label: "挑戦中…",
    color: "border-red-300 bg-red-800 animate-pulse",
  },
  success: {
    label: "解除成功!",
    color:
      "border-emerald-200 bg-emerald-700 shadow-[0_0_40px_8px_rgb(52_211_153/0.6)]",
  },
  failed: { label: "失敗", color: "border-zinc-500 bg-zinc-800" },
};

/** 1人分の時計と状況。 */
function SeatCard({ state }: { state: SeatState }) {
  const [pending, startTransition] = useTransition();
  const status = seatStatus(state);
  const { label, color } = STATUS_VIEW[status];
  const { seat, stoppedMs } = state;
  // 0 は、途中で画面を開き直した記録なので、時間としては表示しない
  const stopped = stoppedMs ? formatSeconds(stoppedMs) : null;
  const diff = stoppedMs ? stoppedMs - state.targetSec * 1000 : null;

  return (
    <li
      className={`flex flex-col items-center gap-2 rounded-2xl border-4 px-2 py-4 ${color}`}
    >
      <span className="font-bold">{seat}</span>
      <span className="oto-display text-lg text-amber-200 sm:text-2xl">
        目標 {state.targetSec}秒
      </span>
      <span className="font-mono text-3xl font-black tabular-nums [text-shadow:0_0_16px_currentColor] sm:text-6xl">
        {stopped ?? "--.--"}
      </span>
      <span className="text-sm">
        {diff === null
          ? " "
          : `${diff >= 0 ? "+" : "-"}${formatSeconds(Math.abs(diff))}`}
      </span>
      <span
        key={label}
        className="oto-display animate-[bear-pop_0.4s_ease-out] sm:text-2xl"
      >
        {label}
      </span>
      {status !== "success" && isSeat(seat) && (
        <button
          type="button"
          disabled={pending}
          onClick={() => startTransition(() => forceTimerSuccess(seat))}
          className="rounded-full border border-white/60 px-2 py-1 text-xs disabled:opacity-60"
        >
          成功にする
        </button>
      )}
    </li>
  );
}

/** 3人の状況と、再挑戦ボタン、難易度の選択を表示する。 */
export function TimerHost({
  seats,
  nextDifficulty,
}: {
  seats: SeatState[];
  nextDifficulty: Difficulty;
}) {
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();
  const someoneFailed = seats.some((state) => seatStatus(state) === "failed");

  /** 再挑戦を始める。 */
  const retry = () =>
    startTransition(async () => {
      await retryTimer();
      setConfirming(false);
    });

  return (
    <div className="flex w-full max-w-5xl flex-col items-center gap-4">
      <ul className="grid w-full grid-cols-3 gap-2 sm:gap-5">
        {seats.map((state) => (
          <SeatCard key={state.seat} state={state} />
        ))}
      </ul>
      <p className="text-sm">
        この回の誤差: ±{formatSeconds(seats[0].toleranceMs)}秒
      </p>
      <button
        type="button"
        disabled={pending}
        // 失敗した人がいないときは、成功の記録を消してしまわないように、もう一度押してもらう
        onClick={() =>
          someoneFailed || confirming ? retry() : setConfirming(true)
        }
        className={`${PRIMARY_BUTTON} text-base`}
      >
        {confirming && !someoneFailed
          ? "失敗した人はいません。もう一度押すと再挑戦"
          : "再挑戦(3人全員)"}
      </button>
      <div className="flex items-center gap-2 text-sm">
        <span>次の回の難易度</span>
        {(Object.keys(DIFFICULTIES) as Difficulty[]).map((key) => (
          <button
            key={key}
            type="button"
            aria-pressed={key === nextDifficulty}
            disabled={pending}
            onClick={() => startTransition(() => changeDifficulty(key))}
            className="rounded-full border border-amber-200/60 px-4 py-2 aria-pressed:bg-amber-300 aria-pressed:font-bold aria-pressed:text-red-950"
          >
            {DIFFICULTIES[key].label}
          </button>
        ))}
      </div>
    </div>
  );
}
