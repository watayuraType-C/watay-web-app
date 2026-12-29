/**
 * RANKITO のゲーム画面の本体。状態を2秒ごとに取得し、段階(出題待ち / 相談 / めくり中 / 結果)に応じて中身を切り替える。
 */
"use client";

import { useState } from "react";
import { TableHeader } from "@/components/game/table-header";
import { useTableState } from "@/components/game/use-table-state";
import { THEME_IDS, type ThemeId } from "@/features/rankito/themes";
import type { RankitoStateView } from "@/features/rankito/state";
import { changeAdminAction } from "../actions";
import { RevealScreen } from "./reveal-screen";
import { TalkScreen } from "./talk-screen";
import { Screen } from "./ui";
import { WaitingScreen } from "./waiting-screen";

/** テーブルのゲーム画面を表示する。 */
export function GameScreen({ tableId }: { tableId: string }) {
  const { state, refresh, unstable } = useTableState<RankitoStateView>(
    `/api/rankito/tables/${tableId}/state`,
    "/rankito",
  );
  // 出題フォームで選んでいるカラーモード。開いたときは、ランダムに1つ選ばれている。
  // 読み込み前の表示には使わないので、サーバーとブラウザで値が違っても、表示は食い違わない
  const [draftTheme, setDraftTheme] = useState<ThemeId>(
    () => THEME_IDS[Math.floor(Math.random() * THEME_IDS.length)],
  );

  if (!state) {
    return (
      <Screen>
        <p className="pt-24 text-center text-tf-muted">読み込んでいます…</p>
      </Screen>
    );
  }

  const { round } = state;
  const { phase } = state.table;
  const isAdmin = state.me === state.table.adminUserId;
  // 管理者が出題フォームで選んでいる間だけは、管理者の画面を、選んだモードでプレビューする
  const theme = phase === "WAITING" && isAdmin ? draftTheme : state.theme;

  return (
    <Screen theme={theme}>
      <TableHeader
        table={state.table}
        members={state.members}
        me={state.me}
        // 相談中だけ、誰がたとえを書き終えたかを出す
        progress={
          phase === "TALKING" && round
            ? {
                label: "たとえ",
                userIds: round.cards
                  .filter((card) => card.hint !== null)
                  .map((card) => card.userId),
              }
            : undefined
        }
        gameName="RANKITO"
        joinPath={`/rankito/join/${tableId}`}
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
        {phase === "WAITING" && (
          <WaitingScreen
            state={state}
            isAdmin={isAdmin}
            refresh={refresh}
            theme={draftTheme}
            onThemeChange={setDraftTheme}
          />
        )}
        {phase === "TALKING" && round && (
          // 回や管理者が変わったら、入力中のたとえや、手元の並びを、作り直す
          <TalkScreen
            key={`${round.id}:${isAdmin}`}
            state={state}
            round={round}
            isAdmin={isAdmin}
            refresh={refresh}
          />
        )}
        {/* めくり中と結果は、同じ部品で続けて表示する(最後の1枚の演出が、途切れないように) */}
        {(phase === "REVEALING" || phase === "FINISHED") && round && (
          <RevealScreen
            key={round.id}
            state={state}
            round={round}
            isAdmin={isAdmin}
            refresh={refresh}
          />
        )}
      </div>
    </Screen>
  );
}
