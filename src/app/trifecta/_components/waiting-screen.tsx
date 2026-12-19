/**
 * 出題待ちの画面。管理者には出題フォーム、それ以外には待ち表示を出す。合計点の順位も表示する。
 */
"use client";

import { useState } from "react";
import {
  MAX_OPTION_LENGTH,
  MAX_QUESTION_LENGTH,
  startRoundSchema,
} from "@/features/trifecta/schema";
import type { ThemeId } from "@/features/trifecta/themes";
import { OPTION_COUNT } from "@/features/trifecta/scoring";
import type { TableStateView } from "@/features/trifecta/state";
import { startRoundAction } from "../actions";
import { AiDraftPanel } from "./ai-draft-panel";
import { ThemePicker } from "./theme-picker";
import { CARD, ErrorMessage, INPUT, PRIMARY_BUTTON, TEXTAREA } from "./ui";
import { useAction } from "./use-action";

/**
 * 出題待ちの画面を表示する。
 */
export function WaitingScreen({
  state,
  isAdmin,
  refresh,
  theme,
  onThemeChange,
}: {
  state: TableStateView;
  isAdmin: boolean;
  refresh: () => Promise<void>;
  /** 出題フォームで選んでいるカラーモード(管理者だけが使う)。 */
  theme: ThemeId;
  onThemeChange: (theme: ThemeId) => void;
}) {
  return (
    <div className="flex flex-col gap-6">
      {isAdmin ? (
        <StartForm
          state={state}
          refresh={refresh}
          theme={theme}
          onThemeChange={onThemeChange}
        />
      ) : (
        <p className={`${CARD} px-4 py-8 text-center text-tf-muted`}>
          出題を待っています…
        </p>
      )}
      <Standings state={state} />
    </div>
  );
}

/** 管理者の出題フォーム。質問、選択肢7個、オーナーを入力して開始する。 */
function StartForm({
  state,
  refresh,
  theme,
  onThemeChange,
}: {
  state: TableStateView;
  refresh: () => Promise<void>;
  theme: ThemeId;
  onThemeChange: (theme: ThemeId) => void;
}) {
  const [question, setQuestion] = useState("");
  const [options, setOptions] = useState<string[]>(
    Array(OPTION_COUNT).fill(""),
  );
  const [ownerUserId, setOwnerUserId] = useState("");
  const { busy, error, run } = useAction(refresh);

  // 送る前に、サーバーと同じ検査をして、足りないうちは「開始」を押せなくする(サーバーでも検査する)
  const parsed = startRoundSchema.safeParse({
    question,
    options,
    ownerUserId,
    theme,
  });
  const touched = question !== "" || options.some((option) => option !== "");

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (!parsed.success) return;
        void run(() => startRoundAction(state.table.id, parsed.data));
      }}
      className={`${CARD} flex flex-col gap-3 p-4`}
    >
      <h2 className="text-lg font-black">出題する</h2>

      <AiDraftPanel
        tableId={state.table.id}
        hasContent={touched}
        onApply={(draft) => {
          setQuestion(draft.question);
          setOptions(draft.options);
        }}
      />

      <label className="text-xs font-bold text-tf-muted" htmlFor="question">
        質問
      </label>
      <textarea
        id="question"
        value={question}
        onChange={(event) => setQuestion(event.target.value)}
        rows={3}
        maxLength={MAX_QUESTION_LENGTH}
        placeholder="例: 今までで一番ダサかった夜の黒歴史は?"
        className={TEXTAREA}
      />
      <CharCount length={question.length} max={MAX_QUESTION_LENGTH} />

      <p className="text-xs font-bold text-tf-muted">
        選択肢({OPTION_COUNT}個)
      </p>
      {options.map((option, index) => (
        <div key={index} className="flex flex-col gap-1">
          <textarea
            aria-label={`選択肢${index + 1}`}
            value={option}
            onChange={(event) =>
              setOptions(
                options.map((old, i) =>
                  i === index ? event.target.value : old,
                ),
              )
            }
            rows={2}
            maxLength={MAX_OPTION_LENGTH}
            placeholder={`選択肢${index + 1}`}
            className={TEXTAREA}
          />
          <CharCount length={option.length} max={MAX_OPTION_LENGTH} />
        </div>
      ))}

      <label className="text-xs font-bold text-tf-muted" htmlFor="owner">
        オーナー(正解を決める人)
      </label>
      <select
        id="owner"
        value={ownerUserId}
        onChange={(event) => setOwnerUserId(event.target.value)}
        className={INPUT}
      >
        <option value="">選んでください</option>
        {state.members.map((member) => (
          <option key={member.userId} value={member.userId}>
            {member.displayName}
            {member.online ? "" : "(オフライン)"}
          </option>
        ))}
      </select>

      <p className="text-xs font-bold text-tf-muted">
        カラーモード(選ぶと、全員の画面の色が変わります)
      </p>
      <ThemePicker value={theme} onChange={onThemeChange} />

      {touched && !parsed.success && (
        <p className="text-sm text-tf-muted">
          {parsed.error.issues[0]?.message}
        </p>
      )}
      <button
        type="submit"
        disabled={busy || !parsed.success}
        className={PRIMARY_BUTTON}
      >
        {busy ? "開始しています…" : "開始"}
      </button>
      <ErrorMessage message={error} />
    </form>
  );
}

/**
 * 入力した文字数を表示する。上限に近づいたときだけ出して、普段は画面をすっきりさせる。
 */
function CharCount({ length, max }: { length: number; max: number }) {
  if (length < max * 0.8) return null;
  return (
    <p className="text-right text-xs text-tf-muted">
      {length}/{max}
    </p>
  );
}

/** これまでの合計点の順位。まだ点がなければ、参加者の一覧として表示する。 */
function Standings({ state }: { state: TableStateView }) {
  const rows = state.standings ?? [];
  const hasScores = rows.some((row) => row.total > 0);
  return (
    <section>
      <h2 className="mb-2 text-lg font-bold">
        {hasScores ? "ここまでの順位" : "参加者"}
      </h2>
      <ol className={`${CARD} divide-y divide-tf-line/60 overflow-hidden`}>
        {rows.map((row) => (
          <li
            key={row.userId}
            className="flex min-h-12 items-center gap-3 px-4"
          >
            {hasScores && (
              <span className="w-6 text-center font-black text-tf-ink">
                {row.rank}
              </span>
            )}
            <span className="min-w-0 flex-1 truncate">
              {row.displayName}
              {row.userId === state.me && (
                <span className="ml-1 text-xs text-tf-muted">(自分)</span>
              )}
            </span>
            {hasScores && (
              <span className="font-bold tabular-nums">{row.total}点</span>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
