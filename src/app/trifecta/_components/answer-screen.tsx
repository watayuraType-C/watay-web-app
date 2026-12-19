/**
 * 回答の画面。質問と7つの選択肢を表示し、タップで上位3つを順番に選ぶ。
 * 管理者には、締め切りと、オーナー未回答のときの中止ボタンも表示する。
 */
"use client";

import { useRef, useState } from "react";
import type { RoundView, TableStateView } from "@/features/trifecta/state";
import {
  cancelRoundAction,
  closeRoundAction,
  submitPicksAction,
} from "../actions";
import { ErrorMessage, PRIMARY_BUTTON, SECONDARY_BUTTON } from "./ui";
import { useAction } from "./use-action";

/** 3つの順位の枠。選択した選択肢の番号が入り、空きは null。 */
type Slots = (number | null)[];

/** 保存の状態。 */
type SaveState = "idle" | "saving" | "saved" | "error";

/**
 * 回答の画面を表示する。
 * `round.myPicks` は、最初の表示のときだけ使う(以降は、手元の選択を優先する。2秒ごとの更新で、選択中の内容が消えないように)。
 */
export function AnswerScreen({
  state,
  round,
  isAdmin,
  refresh,
}: {
  state: TableStateView;
  round: RoundView;
  isAdmin: boolean;
  refresh: () => Promise<void>;
}) {
  const [slots, setSlots] = useState<Slots>(() =>
    [0, 1, 2].map((i) => round.myPicks?.[i] ?? null),
  );
  const [saveState, setSaveState] = useState<SaveState>(
    round.myPicks ? "saved" : "idle",
  );
  const [saveError, setSaveError] = useState<string | null>(null);
  // 保存の完了が前後しても、古い結果で表示を上書きしないための番号
  const saveSeq = useRef(0);
  const control = useAction(refresh);

  const isOwner = state.me === round.ownerUserId;
  const ownerName =
    state.members.find((m) => m.userId === round.ownerUserId)?.displayName ??
    "オーナー";
  const ownerAnswered = round.answeredUserIds.includes(round.ownerUserId);
  const complete = slots.every((slot) => slot !== null);

  /** 3つ選び終えた回答を、サーバーへ保存する。 */
  async function save(picks: Slots) {
    const seq = ++saveSeq.current;
    setSaveState("saving");
    setSaveError(null);
    try {
      const result = await submitPicksAction(state.table.id, picks);
      if (seq !== saveSeq.current) return;
      if (result.ok) {
        setSaveState("saved");
        void refresh();
      } else {
        setSaveState("error");
        setSaveError(result.error);
      }
    } catch {
      if (seq !== saveSeq.current) return;
      setSaveState("error");
      setSaveError("通信に失敗しました");
    }
  }

  /** 選択肢をタップする。未選択なら、空いている一番上の順位に入れ、選択済みなら取り消す。 */
  function tap(index: number) {
    const next = [...slots];
    const taken = next.indexOf(index);
    if (taken >= 0) {
      next[taken] = null;
    } else {
      const free = next.indexOf(null);
      if (free < 0) return;
      next[free] = index;
    }
    setSlots(next);
    // 3つそろったときだけ保存する(途中の状態は、保存しない)
    if (next.every((slot) => slot !== null)) void save(next);
  }

  return (
    <div className="flex flex-col gap-4">
      <section className="rounded-xl bg-slate-900 p-4">
        <p className="text-xs text-slate-400">第{round.seq}問</p>
        <p className="mt-1 text-xl font-bold leading-snug">{round.question}</p>
        <p className="mt-3 text-sm text-slate-300">
          {isOwner ? (
            <>
              あなたが<b className="text-amber-300">出題者(オーナー)</b>です。
              <b>自分の価値観</b>
              で、上位3つを選んでください(これが正解になります)。
            </>
          ) : (
            <>
              <b className="text-amber-300">{ownerName}</b>
              さんの価値観を想像して、上位3つを順番に選んでください。
            </>
          )}
        </p>
      </section>

      <ul className="flex flex-col gap-2">
        {round.options.map((option, index) => {
          const rank = slots.indexOf(index) + 1; // 0 なら未選択
          return (
            <li key={index}>
              <button
                type="button"
                onClick={() => tap(index)}
                aria-pressed={rank > 0}
                className={`flex min-h-14 w-full items-center gap-3 rounded-xl border-2 px-3 py-2 text-left text-base ${
                  rank > 0
                    ? "border-amber-400 bg-amber-400/15"
                    : "border-slate-700 bg-slate-900 hover:bg-slate-800"
                }`}
              >
                <span
                  className={`flex size-9 shrink-0 items-center justify-center rounded-full font-black ${
                    rank > 0
                      ? "bg-amber-400 text-slate-950"
                      : "border border-slate-600 text-transparent"
                  }`}
                >
                  {rank > 0 ? rank : "・"}
                </span>
                <span className="min-w-0 flex-1 break-words">{option}</span>
              </button>
            </li>
          );
        })}
      </ul>

      <p role="status" className="min-h-6 text-center text-sm text-slate-300">
        {saveState === "saving" && "保存しています…"}
        {saveState === "saved" &&
          complete &&
          "回答しました。締め切りまで、何度でも変更できます"}
        {saveState === "idle" &&
          "タップで、1位 → 2位 → 3位の順に選びます(もう一度タップで取り消し)"}
        {saveState !== "saving" &&
          !complete &&
          saveState !== "idle" &&
          "3つ選ぶと保存されます(保存済みの回答は、そのままです)"}
      </p>
      {saveState === "error" && (
        <div>
          <ErrorMessage message={saveError} />
          {complete && (
            <button
              type="button"
              onClick={() => void save(slots)}
              className={`${SECONDARY_BUTTON} mt-2`}
            >
              もう一度保存する
            </button>
          )}
        </div>
      )}

      <section>
        <h2 className="mb-2 text-sm text-slate-300">回答済みの人</h2>
        <ul className="flex flex-wrap gap-2">
          {state.members.map((member) => {
            const answered = round.answeredUserIds.includes(member.userId);
            return (
              <li
                key={member.userId}
                className={`rounded-full px-3 py-1 text-sm ${
                  answered
                    ? "bg-emerald-900 text-emerald-100"
                    : "bg-slate-800 text-slate-400"
                }`}
              >
                {answered ? "✓ " : ""}
                {member.displayName}
                {member.userId === round.ownerUserId ? "(オーナー)" : ""}
              </li>
            );
          })}
        </ul>
      </section>

      {isAdmin && (
        <section className="flex flex-col gap-2 border-t border-slate-800 pt-4">
          <h2 className="text-sm text-slate-300">管理者の操作</h2>
          <button
            type="button"
            disabled={!ownerAnswered || control.busy}
            onClick={() => {
              if (
                !window.confirm(
                  "締め切りますか?(締め切ると、回答は変更できません)",
                )
              )
                return;
              void control.run(() => closeRoundAction(state.table.id));
            }}
            className={PRIMARY_BUTTON}
          >
            締め切る
          </button>
          {!ownerAnswered && (
            <>
              <p className="text-sm text-slate-400">
                オーナーが回答するまで、締め切れません。
              </p>
              <button
                type="button"
                disabled={control.busy}
                onClick={() => {
                  if (
                    !window.confirm("このゲームを中止しますか?(採点しません)")
                  )
                    return;
                  void control.run(() => cancelRoundAction(state.table.id));
                }}
                className={SECONDARY_BUTTON}
              >
                このゲームを中止
              </button>
            </>
          )}
          <ErrorMessage message={control.error} />
        </section>
      )}
    </div>
  );
}
