/**
 * 正解発表の画面。3位 → 2位 → 1位の順に、オーナーの選択をだんだん明かし、
 * そのあと、自分の的中の種類と獲得点数を表示する。点数が高いほど、演出を派手にする。
 * 演出は、各自の画面で動かす(全員の同期はしない)。同じ回は、同じ端末で、一度見たら流さない。
 */
"use client";

import { useEffect, useState } from "react";
import type { RoundView, TableStateView } from "@/features/trifecta/state";
import { Confetti } from "@/components/game/confetti";
import { prefersReducedMotion } from "@/components/game/motion";
import { CountUp } from "./count-up";
import { HIT_LABEL, KIND_LABEL } from "./labels";
import {
  EFFECTS,
  FINAL_STEP,
  hasSeenReveal,
  markRevealSeen,
  STEP_TIMES_MS,
} from "./reveal-effects";
import { CARD, PRIMARY_BUTTON, SECONDARY_BUTTON } from "./ui";

/** 画面の持ち主が決める、演出の流し方。`id` を変えると、演出が最初からやり直しになる。 */
type Run = { animate: boolean; id: number };

/**
 * 発表の画面を表示する。「結果」ボタンで、全員の結果一覧へ進む。
 */
export function RevealScreen({
  state,
  round,
  onShowResults,
}: {
  state: TableStateView;
  round: RoundView;
  onShowResults: () => void;
}) {
  // すでに見た回(リロードなど)は、演出なしで、結果をすぐ表示する
  const [run, setRun] = useState<Run>(() => ({
    animate: !hasSeenReveal(round.id),
    id: 0,
  }));

  return (
    <RevealShow
      key={run.id}
      animate={run.animate}
      state={state}
      round={round}
      onShowResults={onShowResults}
      onReplay={() => setRun((old) => ({ animate: true, id: old.id + 1 }))}
    />
  );
}

/** 演出の本体。`animate` が false なら、最後の状態から始める。 */
function RevealShow({
  animate,
  state,
  round,
  onShowResults,
  onReplay,
}: {
  animate: boolean;
  state: TableStateView;
  round: RoundView;
  onShowResults: () => void;
  onReplay: () => void;
}) {
  // 「動きを減らす」設定の人には、アニメーションを使わず、間と点数の表示だけにする
  const [reduced] = useState(prefersReducedMotion);
  // 0=まだ何も出さない / 1=3位 / 2=2位 / 3=1位 / 4=自分の結果(最後)
  const [step, setStep] = useState(animate ? 0 : FINAL_STEP);

  useEffect(() => {
    if (!animate) return;
    markRevealSeen(round.id);
    // 「スキップ」を押したあとに、遅れて来る古いタイマーで、段階が戻らないよう、大きい方を採用する
    const timers = STEP_TIMES_MS.map((ms, index) =>
      setTimeout(() => setStep((old) => Math.max(old, index + 1)), ms),
    );
    return () => timers.forEach(clearTimeout);
  }, [animate, round.id]);

  const mine = round.results?.find((row) => row.userId === state.me);
  const ownerPicks = round.ownerPicks ?? [];
  const finished = step >= FINAL_STEP;
  /** アニメーションのクラスを、動きを減らす設定のときは外す。 */
  const motion = (className: string) => (reduced ? "" : className);

  // 自分の結果に応じた、演出の強さ(採点された人だけ。それ以外は、演出なし)
  const hitType = mine?.kind === "SCORED" ? (mine.hitType ?? "NONE") : "NONE";
  const effect = EFFECTS[hitType];

  return (
    <div className="flex flex-col gap-4">
      {/* 全画面の光(サンレンタンだけ)と、紙吹雪。自分の結果が出る段階で始める */}
      {animate && finished && !reduced && effect.flash && (
        <div
          aria-hidden
          className="pointer-events-none fixed inset-0 z-30 animate-trifecta-flash bg-tf-surface"
        />
      )}
      {animate && finished && !reduced && effect.confetti > 0 && (
        <Confetti count={effect.confetti} />
      )}

      <section className={`${CARD} p-4`}>
        <p className="text-xs font-bold tracking-widest text-tf-muted">
          第{round.seq}問の正解
        </p>
        <p className="mt-1 whitespace-pre-wrap break-words text-base font-black leading-snug">
          {round.question}
        </p>
        {/* 1位 → 3位の並びで置き、明かす順番は、3位 → 2位 → 1位。明かす前は伏せて、位置は動かさない */}
        <ol className="mt-3 flex flex-col gap-2">
          {[0, 1, 2].map((index) => {
            const rank = index + 1;
            // 3位は step 1、2位は step 2、1位は step 3 で明かす
            const revealed = step >= 4 - rank;
            const isFirst = rank === 1;
            return (
              <li
                key={rank}
                className={`flex items-start gap-3 rounded-lg px-3 py-2.5 ${
                  isFirst ? "min-h-16" : "min-h-12"
                } ${revealed ? "bg-tf-surface2" : "bg-tf-surface2/40"} ${
                  revealed && isFirst && animate
                    ? motion("animate-trifecta-glow")
                    : ""
                }`}
              >
                <span className="shrink-0 font-black text-tf-ink">
                  {rank}位
                </span>
                {revealed ? (
                  <span
                    className={`min-w-0 whitespace-pre-wrap break-words text-sm font-bold leading-relaxed ${
                      animate ? motion("animate-trifecta-pop") : ""
                    }`}
                  >
                    {round.options[ownerPicks[index]]}
                  </span>
                ) : (
                  <span aria-hidden className="text-tf-muted/60">
                    ？？？
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      </section>

      {finished && mine && (
        <section
          className={`${CARD} p-5 text-center ${
            animate && effect.glow ? motion("animate-trifecta-glow") : ""
          }`}
        >
          {mine.kind === "SCORED" ? (
            <>
              <p
                className={`font-black ${effect.titleClass} ${effect.titleColor} ${
                  animate ? motion("animate-trifecta-pop") : ""
                }`}
              >
                {HIT_LABEL[hitType]}
                {mine.points ? "!" : ""}
              </p>
              <p className="mt-2 text-5xl font-black tabular-nums">
                +
                <CountUp
                  to={mine.points ?? 0}
                  // 点数が高いほど、長く数える
                  durationMs={500 + (mine.points ?? 0) * 200}
                  instant={!animate || reduced}
                />
                <span className="ml-1 text-2xl">点</span>
              </p>
            </>
          ) : (
            <p className="text-lg font-bold">
              {mine.kind === "OWNER"
                ? "あなたは出題者でした(採点なし)"
                : `今回は回答がありませんでした(${KIND_LABEL[mine.kind]}・0点)`}
            </p>
          )}
        </section>
      )}

      {finished ? (
        <>
          <button
            type="button"
            onClick={onShowResults}
            className={PRIMARY_BUTTON}
          >
            結果
          </button>
          {!animate && (
            <button
              type="button"
              onClick={onReplay}
              className={SECONDARY_BUTTON}
            >
              もう一度見る
            </button>
          )}
        </>
      ) : (
        <button
          type="button"
          onClick={() => setStep(FINAL_STEP)}
          className="self-center py-3 text-sm text-tf-muted underline"
        >
          スキップ
        </button>
      )}
    </div>
  );
}
