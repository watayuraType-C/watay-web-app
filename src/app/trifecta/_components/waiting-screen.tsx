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
import { draftRoundAction, startRoundAction } from "../actions";
import { AiDraftPanel } from "@/components/game/ai-draft-panel";
import { Standings } from "@/components/game/standings";
import { ThemePicker } from "@/components/game/theme-picker";
import { CARD, ErrorMessage, INPUT, PRIMARY_BUTTON, TEXTAREA } from "./ui";
import { useAction } from "@/components/game/use-action";
import { THEME_OPTIONS } from "./theme-options";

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
      <Standings rows={state.standings ?? []} me={state.me} />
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
        requestDraft={(request) => draftRoundAction(state.table.id, request)}
        placeholder="例: 男5人の飲み会向け。黒歴史系で、選択肢は長めの文章で"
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
      <ThemePicker
        options={THEME_OPTIONS}
        value={theme}
        onChange={onThemeChange}
      />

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
