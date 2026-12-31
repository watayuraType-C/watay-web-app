/**
 * 挑戦5の主催者の画面(テレビ)。3人の進み具合を横に並んだコースで見せ、開始やクリア扱いを操作する。
 */
"use client";

import Image from "next/image";
import { useState, useTransition } from "react";
import {
  type ChaseState,
  DEFAULT_LEVEL,
  type Level,
  LEVELS,
  type Runner,
  runnerStatus,
} from "@/features/otoshidama2027/chase";
import type { Seat } from "@/features/otoshidama2027/timer";
import { forceChaseSuccess, startChaseAction } from "../actions";
import { Shout } from "./bear-scene";
import { PRIMARY_BUTTON } from "./screen";

/** 1人分のコース。バイクの位置は、経った時間から決める。 */
function Lane({
  runner,
  ms,
  durationMs,
  reload,
}: {
  runner: Runner & { seat: Seat };
  ms: number;
  durationMs: number;
  reload: () => Promise<void>;
}) {
  const [pending, startTransition] = useTransition();
  const status = runnerStatus(runner);
  // クリア扱いはゴールに、アウトはぶつかった場所に置く
  const at = status === "success" ? durationMs : (runner.endedMs ?? ms);
  const progress = Math.min(Math.max(at / durationMs, 0), 1);
  // 走り切る時間を過ぎても結果が届かないときは、スマホの通信などを確かめてもらう
  const silent = status === "running" && ms > durationMs + 4000;
  const label = {
    running: silent ? "応答なし" : "追跡中",
    success: "成功!",
    failed: "アウト!",
  }[status];

  return (
    <li className="flex items-center gap-3">
      <span className="w-16 font-bold">{runner.seat}</span>
      <div
        className={`relative h-20 flex-1 overflow-hidden rounded-2xl border-b-8 border-white/30 ${status === "failed" ? "bg-zinc-800" : status === "success" ? "bg-emerald-800" : "bg-black/40"}`}
      >
        <Image
          src="/otoshidama2027/chase-hero.webp"
          alt=""
          width={800}
          height={700}
          unoptimized
          loading="eager"
          className={`absolute bottom-0 h-16 w-auto transition-[left] duration-100 ${status === "failed" ? "rotate-45 grayscale" : ""}`}
          style={{ left: `${progress * 76}%` }}
        />
        <Image
          src="/otoshidama2027/chase-bear.webp"
          alt=""
          width={800}
          height={700}
          unoptimized
          loading="eager"
          className="absolute right-0 bottom-0 h-16 w-auto"
        />
      </div>
      <span className="w-24 text-xl font-black">{label}</span>
      <button
        type="button"
        disabled={pending || status === "success"}
        onClick={() =>
          startTransition(async () => {
            await forceChaseSuccess(runner.seat);
            await reload();
          })
        }
        className="rounded-full border border-white/60 px-3 py-2 text-xs disabled:opacity-30"
      >
        クリア扱い
      </button>
    </li>
  );
}

/** コースと、難易度の選択、開始と再挑戦のボタンを表示する。 */
export function ChaseHost({
  state,
  now,
  reload,
  onStart,
}: {
  state: ChaseState;
  now: number;
  reload: () => Promise<void>;
  /** 開始の前に、音を出せるようにするために呼ぶ。 */
  onStart: () => void;
}) {
  const [level, setLevel] = useState<Level>(state.run?.level ?? DEFAULT_LEVEL);
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();
  const { run, runners } = state;
  const ms = run ? now - run.startAt : 0;
  const someoneFailed = runners.some(
    (runner) => runnerStatus(runner) === "failed",
  );

  /** 新しい回を始める。 */
  const start = () => {
    onStart();
    startTransition(async () => {
      await startChaseAction(level);
      await reload();
      setConfirming(false);
    });
  };

  return (
    <div className="flex w-full max-w-5xl flex-col items-center gap-4">
      <p className="text-2xl font-black">
        ジャンプで障害物をよけて、3人全員がクマに追いつけ!
      </p>
      {run && (
        <div className="relative w-full">
          <ul className="flex flex-col gap-3">
            {runners.map((runner) => (
              <Lane
                key={runner.seat}
                runner={runner}
                ms={ms}
                durationMs={LEVELS[run.level].durationMs}
                reload={reload}
              />
            ))}
          </ul>
          {ms < 0 && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <Shout key={Math.ceil(-ms / 1000)}>{Math.ceil(-ms / 1000)}</Shout>
            </div>
          )}
        </div>
      )}
      {someoneFailed && (
        <p role="status" className="text-2xl font-black text-amber-300">
          アウトが出た! 全員でやり直し
        </p>
      )}
      <button
        type="button"
        disabled={pending}
        // 走っている途中の回を消してしまわないように、アウトが無いときは、もう一度押してもらう
        onClick={() =>
          !run || someoneFailed || confirming ? start() : setConfirming(true)
        }
        className={PRIMARY_BUTTON}
      >
        {!run
          ? "追跡スタート"
          : confirming && !someoneFailed
            ? "アウトの人はいません。もう一度押すとやり直し"
            : "もう一度スタート(3人全員)"}
      </button>
      <div className="flex items-center gap-2 text-sm">
        <span>次の回の難易度</span>
        {(Object.keys(LEVELS) as Level[]).map((key) => (
          <button
            key={key}
            type="button"
            aria-pressed={key === level}
            onClick={() => setLevel(key)}
            className="rounded-full border border-amber-200/60 px-4 py-2 aria-pressed:bg-amber-300 aria-pressed:font-bold aria-pressed:text-red-950"
          >
            {LEVELS[key].label}
          </button>
        ))}
      </div>
    </div>
  );
}
