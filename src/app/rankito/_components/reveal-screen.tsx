/**
 * めくる画面と、結果の画面。小さい側から1枚ずつ数字が開き、全部開くと、正誤と点を表示する。
 * 最後の1枚の演出が途切れないように、2つの段階を、同じ部品で表示する。
 */
"use client";

import { useEffect, useState } from "react";
import { Confetti } from "@/components/game/confetti";
import { prefersReducedMotion } from "@/components/game/motion";
import { Standings } from "@/components/game/standings";
import { CARD, ErrorMessage, PRIMARY_BUTTON } from "@/components/game/ui";
import { useAction } from "@/components/game/use-action";
import type {
  CardView,
  RankitoStateView,
  RoundView,
} from "@/features/rankito/state";
import { nextGameAction, revealNextAction } from "../actions";
import { EdgeLabel, TopicCard } from "./topic-card";

/** 最後の1枚が開いてから、結果を出すまでの時間(ミリ秒)。覆いが抜けて、揺れ終わるのを待つ。 */
const RESULT_DELAY_MS = 1500;

/** めくる画面・結果の画面を表示する。 */
export function RevealScreen({
  state,
  round,
  isAdmin,
  refresh,
}: {
  state: RankitoStateView;
  round: RoundView;
  isAdmin: boolean;
  refresh: () => Promise<void>;
}) {
  const { busy, error, run } = useAction(refresh);
  const [reduced] = useState(prefersReducedMotion);
  // この画面を開いた時点の枚数。リロードのたびに、開いたカードの演出が流れないように覚えておく
  const [openedAtStart] = useState(round.revealedCount);
  const finished = state.table.phase === "FINISHED";
  // 開いたときにすでに結果なら、待たずに出す
  const [showResult, setShowResult] = useState(finished);

  useEffect(() => {
    if (!finished) return;
    const timer = setTimeout(
      () => setShowResult(true),
      reduced ? 0 : RESULT_DELAY_MS,
    );
    return () => clearTimeout(timer);
  }, [finished, reduced]);

  const total = round.cards.length;
  const correct = round.cards.filter((card) => card.result?.point === 1).length;
  const perfect = finished && correct === total;
  const watchedLastCard = openedAtStart < total;

  return (
    <div className="flex flex-col gap-4">
      {showResult && perfect && watchedLastCard && !reduced && (
        <Confetti count={80} />
      )}
      <TopicCard round={round} />

      <section className="flex flex-col gap-2">
        <EdgeLabel number={1} label={round.lowLabel} />
        <ol className="flex flex-col gap-2">
          {round.cards.map((card, index) => {
            const previous = round.cards[index - 1]?.number ?? null;
            return (
              <NumberCard
                key={card.userId}
                card={card}
                position={index + 1}
                isMe={card.userId === state.me}
                animate={!reduced && index >= openedAtStart}
                outOfOrder={
                  card.number !== null &&
                  previous !== null &&
                  card.number < previous
                }
                showResult={showResult}
              />
            );
          })}
        </ol>
        <EdgeLabel number={100} label={round.highLabel} />
      </section>

      {showResult ? (
        <>
          <p
            role="status"
            className={`${CARD} px-4 py-5 text-center text-2xl font-black text-tf-ink ${
              reduced || !watchedLastCard ? "" : "animate-trifecta-pop"
            }`}
          >
            {perfect ? "全員ぴったり!" : `${total}人中 ${correct}人が正解`}
          </p>
          <Standings rows={state.standings ?? []} me={state.me} />
          {isAdmin && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void run(() => nextGameAction(state.table.id))}
              className={PRIMARY_BUTTON}
            >
              次のゲームへ
            </button>
          )}
        </>
      ) : isAdmin ? (
        <button
          type="button"
          disabled={busy || finished}
          onClick={() =>
            void run(() =>
              revealNextAction(state.table.id, round.revealedCount),
            )
          }
          className={PRIMARY_BUTTON}
        >
          次をめくる({round.revealedCount}/{total})
        </button>
      ) : (
        <p className="text-center text-sm text-tf-muted">
          管理者が、1枚ずつめくります({round.revealedCount}/{total})
        </p>
      )}
      <ErrorMessage message={error} />
    </div>
  );
}

/** 数字のカード1枚。開くまでは、数字の場所に覆いをかける。 */
function NumberCard({
  card,
  position,
  isMe,
  animate,
  outOfOrder,
  showResult,
}: {
  card: CardView;
  /** 並べた順位。 */
  position: number;
  isMe: boolean;
  /** 開くときに、演出を流すか。 */
  animate: boolean;
  /** 1つ前のカードより、数字が小さいか(順番が崩れた)。 */
  outOfOrder: boolean;
  showResult: boolean;
}) {
  const open = card.number !== null;
  const result = showResult ? card.result : null;

  return (
    <li
      className={`tf-glass flex items-center gap-3 rounded-2xl p-3 ${
        isMe ? "outline-2 outline-tf-accent" : ""
      } ${outOfOrder && animate ? "animate-rankito-shake" : ""}`}
    >
      <span className="w-5 shrink-0 text-center font-black text-tf-ink">
        {position}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs text-tf-muted">
          {card.displayName}
          {isMe && "(自分)"}
        </p>
        <p className="break-words font-bold">{card.hint}</p>
        {result && (
          <p className="mt-0.5 text-xs font-bold">
            {result.point === 1
              ? "✓ 正解 +1点"
              : `✕ 正しくは${result.correctRank}番目`}
          </p>
        )}
      </div>
      <span
        className={`relative flex h-14 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl text-3xl font-black tabular-nums ${
          outOfOrder ? "bg-red-600 text-white" : "bg-tf-surface2"
        }`}
      >
        {card.number}
        {(!open || animate) && (
          <span
            aria-hidden
            className={`tf-primary absolute inset-0 flex items-center justify-center ${
              open ? "animate-trifecta-uncover" : ""
            }`}
          >
            ？
          </span>
        )}
      </span>
    </li>
  );
}
