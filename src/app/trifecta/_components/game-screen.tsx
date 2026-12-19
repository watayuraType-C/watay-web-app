/**
 * ゲーム画面の本体。状態を2秒ごとに取得し、段階(出題待ち / 回答 / 発表 / 結果)に応じて中身を切り替える。
 */
"use client";

import { useState } from "react";
import { AnswerScreen } from "./answer-screen";
import { Header } from "./header";
import { ResultScreen } from "./result-screen";
import { RevealScreen } from "./reveal-screen";
import { Screen } from "./ui";
import { useTableState } from "./use-table-state";
import { WaitingScreen } from "./waiting-screen";

/**
 * テーブルのゲーム画面を表示する。
 */
export function GameScreen({ tableId }: { tableId: string }) {
  const { state, refresh, unstable } = useTableState(tableId);
  // 「結果」ボタンを押した回のID。DBには保存せず、各自の画面だけで持つ(押していなければ、発表の画面)
  const [resultsShownFor, setResultsShownFor] = useState<string | null>(null);

  if (!state) {
    return (
      <Screen>
        <p className="pt-24 text-center text-slate-400">読み込んでいます…</p>
      </Screen>
    );
  }

  const isAdmin = state.me === state.table.adminUserId;
  const round = state.round;

  return (
    <Screen>
      <Header state={state} refresh={refresh} />
      {unstable && (
        <p
          role="status"
          className="mt-3 rounded-lg bg-yellow-950 px-3 py-2 text-sm text-yellow-200"
        >
          接続が不安定です。自動で、再接続しています…
        </p>
      )}

      <div className="pt-4">
        {state.table.phase === "WAITING" && (
          <WaitingScreen state={state} isAdmin={isAdmin} refresh={refresh} />
        )}
        {state.table.phase === "ANSWERING" && round && (
          // 回が変わったら、選択の状態を作り直すために、回のIDを key にする
          <AnswerScreen
            key={round.id}
            state={state}
            round={round}
            isAdmin={isAdmin}
            refresh={refresh}
          />
        )}
        {state.table.phase === "REVEALED" &&
          round?.status === "CLOSED" &&
          (resultsShownFor === round.id ? (
            <ResultScreen
              state={state}
              round={round}
              isAdmin={isAdmin}
              refresh={refresh}
            />
          ) : (
            <RevealScreen
              key={round.id}
              state={state}
              round={round}
              onShowResults={() => setResultsShownFor(round.id)}
            />
          ))}
      </div>
    </Screen>
  );
}
