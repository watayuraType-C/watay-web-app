/**
 * 出題待ちの画面。管理者には出題フォーム、それ以外には待ち表示を出す。合計点の順位も表示する。
 */
"use client";

import { useState } from "react";
import { AiDraftPanel } from "@/components/game/ai-draft-panel";
import { Standings } from "@/components/game/standings";
import { ThemePicker } from "@/components/game/theme-picker";
import {
  CARD,
  ErrorMessage,
  INPUT,
  PRIMARY_BUTTON,
  TEXTAREA,
} from "@/components/game/ui";
import { useAction } from "@/components/game/use-action";
import type { ThemeId } from "@/features/rankito/themes";
import {
  MAX_LABEL_LENGTH,
  MAX_TOPIC_LENGTH,
  startRoundSchema,
} from "@/features/rankito/schema";
import type { RankitoStateView } from "@/features/rankito/state";
import { draftTopicAction, startRoundAction } from "../actions";
import { THEME_OPTIONS } from "./theme-options";

/** 出題待ちの画面を表示する。 */
export function WaitingScreen({
  state,
  isAdmin,
  refresh,
  theme,
  onThemeChange,
}: {
  state: RankitoStateView;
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

/** 管理者の出題フォーム。お題、両端の意味、今回遊ぶ人、カラーモードを決めて開始する。 */
function StartForm({
  state,
  refresh,
  theme,
  onThemeChange,
}: {
  state: RankitoStateView;
  refresh: () => Promise<void>;
  theme: ThemeId;
  onThemeChange: (theme: ThemeId) => void;
}) {
  const [topic, setTopic] = useState("");
  const [lowLabel, setLowLabel] = useState("");
  const [highLabel, setHighLabel] = useState("");
  // 管理者が、自分で選び直した人だけを覚える。それ以外は「オンラインなら遊ぶ」とするので、
  // フォームを開いたあとに参加した人も、自動で選ばれる
  const [chosen, setChosen] = useState<Record<string, boolean>>({});
  const { busy, error, run } = useAction(refresh);

  const isPlaying = (member: { userId: string; online: boolean }) =>
    chosen[member.userId] ?? member.online;

  // 送る前に、サーバーと同じ検査をして、足りないうちは「開始」を押せなくする(サーバーでも検査する)
  const parsed = startRoundSchema.safeParse({
    topic,
    lowLabel,
    highLabel,
    playerIds: state.members.filter(isPlaying).map((m) => m.userId),
    theme,
  });
  const touched = topic !== "" || lowLabel !== "" || highLabel !== "";

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (!parsed.success) return;
        void run(() => startRoundAction(state.table.id, parsed.data));
      }}
      className={`${CARD} flex flex-col gap-3 p-4`}
    >
      <h2 className="text-lg font-black">お題を出す</h2>

      <AiDraftPanel
        requestDraft={(request) => draftTopicAction(state.table.id, request)}
        placeholder="例: 会社の同期5人の飲み会向け。仕事あるあるで"
        hasContent={touched}
        onApply={(draft) => {
          setTopic(draft.topic);
          setLowLabel(draft.lowLabel);
          setHighLabel(draft.highLabel);
        }}
      />

      <label className="text-xs font-bold text-tf-muted" htmlFor="topic">
        お題
      </label>
      <textarea
        id="topic"
        value={topic}
        onChange={(event) => setTopic(event.target.value)}
        rows={2}
        maxLength={MAX_TOPIC_LENGTH}
        placeholder="例: 無人島に持っていきたいもの"
        className={TEXTAREA}
      />

      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1">
          <label className="text-xs font-bold text-tf-muted" htmlFor="low">
            1の意味
          </label>
          <input
            id="low"
            value={lowLabel}
            onChange={(event) => setLowLabel(event.target.value)}
            maxLength={MAX_LABEL_LENGTH}
            placeholder="例: いらない"
            autoComplete="off"
            className={INPUT}
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs font-bold text-tf-muted" htmlFor="high">
            100の意味
          </label>
          <input
            id="high"
            value={highLabel}
            onChange={(event) => setHighLabel(event.target.value)}
            maxLength={MAX_LABEL_LENGTH}
            placeholder="例: 絶対ほしい"
            autoComplete="off"
            className={INPUT}
          />
        </div>
      </div>

      <fieldset>
        <legend className="mb-1 text-xs font-bold text-tf-muted">
          今回遊ぶ人(選んだ人に、数字を配ります)
        </legend>
        <div className="flex flex-col">
          {state.members.map((member) => (
            <label
              key={member.userId}
              className="flex min-h-11 cursor-pointer items-center gap-3 px-1"
            >
              <input
                type="checkbox"
                checked={isPlaying(member)}
                onChange={(event) =>
                  setChosen({
                    ...chosen,
                    [member.userId]: event.target.checked,
                  })
                }
                className="size-5 accent-tf-accent"
              />
              <span className="min-w-0 flex-1 truncate">
                {member.displayName}
                {!member.online && (
                  <span className="ml-1 text-xs text-tf-muted">
                    (オフライン)
                  </span>
                )}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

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
