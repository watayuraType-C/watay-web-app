/**
 * 正解発表の画面。オーナーの上位3つと、自分の的中の種類・獲得点数を表示する。
 * 演出は、各自の画面で動かす(全員の同期はしない)。
 */
"use client";

import type { RoundView, TableStateView } from "@/features/trifecta/state";
import { HIT_LABEL, KIND_LABEL } from "./labels";
import { PRIMARY_BUTTON } from "./ui";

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
  const mine = round.results?.find((row) => row.userId === state.me);
  const ownerPicks = round.ownerPicks ?? [];

  return (
    <div className="flex flex-col gap-4">
      <section className="rounded-xl bg-slate-900 p-4">
        <p className="text-xs text-slate-400">第{round.seq}問の正解</p>
        <p className="mt-1 font-bold">{round.question}</p>
        <ol className="mt-3 flex flex-col gap-2">
          {ownerPicks.map((pick, index) => (
            <li
              key={index}
              className="flex min-h-12 items-center gap-3 rounded-lg bg-slate-800 px-3"
            >
              <span className="font-black text-amber-300">{index + 1}位</span>
              <span className="break-words">{round.options[pick]}</span>
            </li>
          ))}
        </ol>
      </section>

      {mine && (
        <section className="rounded-xl bg-slate-900 p-4 text-center">
          {mine.kind === "SCORED" && mine.hitType ? (
            <>
              <p className="text-2xl font-black text-amber-300">
                {HIT_LABEL[mine.hitType]}
              </p>
              <p className="mt-1 text-4xl font-black tabular-nums">
                +{mine.points}点
              </p>
            </>
          ) : (
            <p className="text-lg font-bold">
              {mine.kind === "OWNER"
                ? "あなたは出題者でした(採点なし)"
                : `今回は回答がありませんでした(${KIND_LABEL[mine.kind as "UNANSWERED" | "ABSENT"]}・0点)`}
            </p>
          )}
        </section>
      )}

      <button type="button" onClick={onShowResults} className={PRIMARY_BUTTON}>
        結果
      </button>
    </div>
  );
}
