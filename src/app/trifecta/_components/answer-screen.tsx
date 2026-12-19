/**
 * 回答の画面。質問と7つの選択肢を表示し、ドラッグ&ドロップで、上から1位〜7位に並べ替える。
 * 採点の対象は上位3つだけ(4〜7位は、点数に影響しない)。
 * 管理者には、締め切りと、オーナー未回答のときの中止ボタンも表示する。
 */
"use client";

import { useRef, useState } from "react";
import { OPTION_COUNT, TOP_COUNT } from "@/features/trifecta/scoring";
import type { RoundView, TableStateView } from "@/features/trifecta/state";
import {
  cancelRoundAction,
  closeRoundAction,
  submitPicksAction,
} from "../actions";
import { SortableList } from "./sortable-list";
import { CARD, ErrorMessage, PRIMARY_BUTTON, SECONDARY_BUTTON } from "./ui";
import { useAction } from "./use-action";

/** 保存の状態。 */
type SaveState = "idle" | "saving" | "error";

/** 並びを、保存済みの並びと比べるための文字列にする。 */
const keyOf = (order: readonly number[]) => order.join(",");

/** 最初の並び(出題の順)。まだ回答していない人は、ここから並べ替える。 */
const INITIAL_ORDER = Array.from({ length: OPTION_COUNT }, (_, i) => i);

/**
 * 回答の画面を表示する。
 * `round.myPicks` は、最初の表示のときだけ使う(以降は、手元の並びを優先する。2秒ごとの更新で、並べ替え中の内容が戻らないように)。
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
  const [order, setOrder] = useState<number[]>(
    () => round.myPicks ?? INITIAL_ORDER,
  );
  // 最後に保存できた並び。null なら、まだ回答していない
  const [savedKey, setSavedKey] = useState<string | null>(
    round.myPicks ? keyOf(round.myPicks) : null,
  );
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [saveError, setSaveError] = useState<string | null>(null);
  // 保存の完了が前後しても、古い結果で表示を上書きしないための番号
  const saveSeq = useRef(0);
  const control = useAction(refresh);

  const isOwner = state.me === round.ownerUserId;
  const ownerName =
    state.members.find((m) => m.userId === round.ownerUserId)?.displayName ??
    "オーナー";
  const ownerAnswered = round.answeredUserIds.includes(round.ownerUserId);
  const answered = savedKey !== null;
  const dirty = keyOf(order) !== savedKey;

  /** いまの並びを、サーバーへ保存する。 */
  async function save() {
    const seq = ++saveSeq.current;
    const saving = order;
    setSaveState("saving");
    setSaveError(null);
    try {
      const result = await submitPicksAction(state.table.id, saving);
      if (seq !== saveSeq.current) return;
      if (result.ok) {
        setSavedKey(keyOf(saving));
        setSaveState("idle");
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

  return (
    <div className="flex flex-col gap-4">
      <section className={`${CARD} p-4`}>
        <p className="text-xs font-bold tracking-widest text-tf-muted">
          第{round.seq}問
        </p>
        <p className="mt-1 text-xl font-black leading-snug">{round.question}</p>
        <p className="mt-3 text-sm text-tf-muted">
          {isOwner ? (
            <>
              あなたが<b className="text-tf-ink">出題者(オーナー)</b>です。
              <b>自分の価値観</b>で、上から1位〜{OPTION_COUNT}
              位に並べてください(上位{TOP_COUNT}つが正解になります)。
            </>
          ) : (
            <>
              <b className="text-tf-ink">{ownerName}</b>
              さんの価値観を想像して、上から1位〜{OPTION_COUNT}
              位に並べてください(上位{TOP_COUNT}つが採点されます)。
            </>
          )}
        </p>
      </section>

      <SortableList
        order={order}
        labels={round.options}
        topCount={TOP_COUNT}
        dividerLabel={`ここまでが採点の対象(上位${TOP_COUNT}つ)`}
        onChange={setOrder}
      />

      <button
        type="button"
        onClick={() => void save()}
        disabled={saveState === "saving" || (answered && !dirty)}
        className={PRIMARY_BUTTON}
      >
        {saveState === "saving"
          ? "保存しています…"
          : answered
            ? "変更を保存"
            : "この順番で回答する"}
      </button>
      <p role="status" className="min-h-6 text-center text-sm text-tf-muted">
        {!answered && "≡ をつかんで動かすか、↑↓ で、並べ替えてください"}
        {answered &&
          !dirty &&
          "回答しました。締め切りまで、何度でも変更できます"}
        {answered && dirty && "並びが、まだ保存されていません"}
      </p>
      {saveState === "error" && <ErrorMessage message={saveError} />}

      <section>
        <h2 className="mb-2 text-sm font-bold text-tf-muted">回答済みの人</h2>
        <ul className="flex flex-wrap gap-2">
          {state.members.map((member) => {
            const done = round.answeredUserIds.includes(member.userId);
            return (
              <li
                key={member.userId}
                className={`rounded-full px-3 py-1 text-sm ${
                  done
                    ? "bg-tf-accent/20 font-bold text-tf-ink"
                    : "bg-tf-surface2/70 text-tf-muted"
                }`}
              >
                {done ? "✓ " : ""}
                {member.displayName}
                {member.userId === round.ownerUserId ? "(オーナー)" : ""}
              </li>
            );
          })}
        </ul>
      </section>

      {isAdmin && (
        <section className="flex flex-col gap-2 border-t border-tf-line pt-4">
          <h2 className="text-sm font-bold text-tf-muted">管理者の操作</h2>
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
              <p className="text-sm text-tf-muted">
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
