/**
 * ゲーム画面の本体。状態を2秒ごとに取得し、段階(出題待ち / 回答 / 回答公開 / 発表 / 結果)に応じて中身を切り替える。
 */
"use client";

import { useState } from "react";
import { TableHeader } from "@/components/game/table-header";
import { useTableState } from "@/components/game/use-table-state";
import type { TableStateView } from "@/features/trifecta/state";
import { THEME_IDS, type ThemeId } from "@/features/trifecta/themes";
import { changeAdminAction } from "../actions";
import { AnswerScreen } from "./answer-screen";
import { PresentationScreen } from "./presentation-screen";
import { ResultScreen } from "./result-screen";
import { RevealScreen } from "./reveal-screen";
import { Screen } from "./ui";
import { WaitingScreen } from "./waiting-screen";

/**
 * テーブルのゲーム画面を表示する。
 */
export function GameScreen({ tableId }: { tableId: string }) {
  const { state, refresh, unstable } = useTableState<TableStateView>(
    `/api/trifecta/tables/${tableId}/state`,
    "/trifecta",
  );
  // 出題フォームで選んでいるカラーモード。開いたときは、ランダムに1つ選ばれている。
  // 画面の描画には使わず(読み込み前の表示は既定のモード)、サーバーとブラウザで値が違っても、表示は食い違わない
  const [draftTheme, setDraftTheme] = useState<ThemeId>(
    () => THEME_IDS[Math.floor(Math.random() * THEME_IDS.length)],
  );
  // 「結果」ボタンを押した回のID。DBには保存せず、各自の画面だけで持つ(押していなければ、発表の画面)
  const [resultsShownFor, setResultsShownFor] = useState<string | null>(null);

  if (!state) {
    return (
      <Screen>
        <p className="pt-24 text-center text-tf-muted">読み込んでいます…</p>
      </Screen>
    );
  }

  const isAdmin = state.me === state.table.adminUserId;
  const round = state.round;
  // 画面のカラーモード。基本は、その回(出題待ちは直前の回)のモード。
  // 管理者が出題フォームで選んでいる間だけは、管理者の画面を、選んだモードでプレビューする
  const theme: ThemeId =
    state.table.phase === "WAITING" && isAdmin ? draftTheme : state.theme;

  return (
    <Screen theme={theme}>
      <TableHeader
        table={state.table}
        members={state.members}
        me={state.me}
        // 回答中だけ、誰が回答済みかを出す(中身は、締め切るまで分からない)
        progress={
          state.table.phase === "ANSWERING" && round
            ? { label: "回答", userIds: round.answeredUserIds }
            : undefined
        }
        gameName="TRIFECTA"
        joinPath={`/trifecta/join/${tableId}`}
        changeAdmin={(userId) => changeAdminAction(tableId, userId)}
        refresh={refresh}
      />
      {unstable && (
        <p
          role="status"
          className="mt-3 rounded-xl border border-amber-500/40 bg-amber-500/15 px-3 py-2 text-sm text-tf-text"
        >
          接続が不安定です。自動で、再接続しています…
        </p>
      )}

      <div className="pt-4">
        {state.table.phase === "WAITING" && (
          <WaitingScreen
            state={state}
            isAdmin={isAdmin}
            refresh={refresh}
            theme={draftTheme}
            onThemeChange={setDraftTheme}
          />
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
        {state.table.phase === "PRESENTING" && round && (
          <PresentationScreen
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
