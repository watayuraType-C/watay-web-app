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
        className={`relative h-20 flex-1 overflow-hidden rounded-2xl border-4 sm:h-28 ${status === "failed" ? "border-zinc-500 grayscale" : status === "success" ? "border-emerald-300 shadow-[0_0_30px_6px_rgb(52_211_153/0.7)]" : "border-amber-300/60"}`}
      >
        {/* 同じ道路を左右反転して並べ、走っている間だけ流す */}
        <div
          aria-hidden="true"
          className="absolute inset-y-0 left-0 flex w-[200%] animate-[oto-marquee_5s_linear_infinite]"
          style={{
            animationPlayState:
              status === "running" && ms > 0 && !silent ? "running" : "paused",
          }}
        >
          {[0, 1, 2, 3].map((i) => (
            <span
              key={i}
              className={`h-full w-1/4 bg-[url(/otoshidama2027/chase-road.webp)] bg-cover bg-bottom ${i % 2 ? "-scale-x-100" : ""}`}
            />
          ))}
        </div>
        <Image
          src="/otoshidama2027/chase-hero.webp"
          alt=""
          width={800}
          height={700}
          unoptimized
          loading="eager"
          className={`absolute bottom-0 h-16 w-auto sm:h-24 transition-[left] duration-100 ${status === "failed" ? "rotate-45 grayscale" : ""}`}
          style={{ left: `${progress * 76}%` }}
        />
        <Image
          src="/otoshidama2027/chase-bear.webp"
          alt=""
          width={800}
          height={700}
          unoptimized
          loading="eager"
          className="absolute right-0 bottom-0 h-16 w-auto animate-[oto-bob_0.5s_ease-in-out_infinite] sm:h-24"
        />
      </div>
      <span
        key={label}
        className={`oto-display w-24 animate-[bear-pop_0.4s_ease-out] text-lg sm:text-xl ${status === "success" ? "text-emerald-300" : status === "failed" ? "text-red-300" : ""}`}
      >
        {label}
      </span>
      <button
        type="button"
        disabled={pending || status === "success"}
        onClick={() =>
          startTransition(async () => {
            await forceChaseSuccess(runner.seat);
            await reload();
          })
        }
        className="rounded-full border border-white/60 bg-black/50 px-3 py-2 text-xs disabled:opacity-30"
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
      <p className="oto-display text-xl sm:text-3xl">
        <span className="oto-gold">3人全員で、クマに追いつけ!</span>
      </p>
      {!run && (
        <div className="relative aspect-[21/9] w-full max-w-4xl overflow-hidden rounded-2xl border-4 border-amber-300 bg-[url(/otoshidama2027/chase-road.webp)] bg-cover bg-bottom shadow-2xl shadow-black/60">
          <div
            aria-hidden="true"
            className="oto-speed absolute inset-0 opacity-30"
          />
          {(["hero", "bear"] as const).map((name) => (
            <Image
              key={name}
              src={`/otoshidama2027/chase-${name}.webp`}
              alt={name === "hero" ? "追跡サイドカーに乗る3人" : "逃げるクマ"}
              width={800}
              height={675}
              unoptimized
              loading="eager"
              className={`absolute bottom-3 h-[78%] w-auto animate-[oto-bob_0.4s_ease-in-out_infinite] ${name === "hero" ? "left-[6%]" : "right-[6%]"}`}
            />
          ))}
        </div>
      )}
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
        <p role="status" className="oto-display text-2xl text-amber-300">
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
