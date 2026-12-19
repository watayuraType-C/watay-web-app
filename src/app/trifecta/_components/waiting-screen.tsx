/**
 * 出題待ちの画面。管理者には出題フォーム、それ以外には待ち表示を出す。合計点の順位も表示する。
 */
"use client";

import { useState } from "react";
import { startRoundSchema } from "@/features/trifecta/schema";
import { OPTION_COUNT } from "@/features/trifecta/scoring";
import type { TableStateView } from "@/features/trifecta/state";
import { startRoundAction } from "../actions";
import { ErrorMessage, INPUT, PRIMARY_BUTTON } from "./ui";
import { useAction } from "./use-action";

/**
 * 出題待ちの画面を表示する。
 */
export function WaitingScreen({
  state,
  isAdmin,
  refresh,
}: {
  state: TableStateView;
  isAdmin: boolean;
  refresh: () => Promise<void>;
}) {
  return (
    <div className="flex flex-col gap-6">
      {isAdmin ? (
        <StartForm state={state} refresh={refresh} />
      ) : (
        <p className="rounded-xl bg-slate-900 px-4 py-6 text-center text-slate-300">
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
}: {
  state: TableStateView;
  refresh: () => Promise<void>;
}) {
  const [question, setQuestion] = useState("");
  const [options, setOptions] = useState<string[]>(
    Array(OPTION_COUNT).fill(""),
  );
  const [ownerUserId, setOwnerUserId] = useState("");
  const { busy, error, run } = useAction(refresh);

  // 送る前に、サーバーと同じ検査をして、足りないうちは「開始」を押せなくする(サーバーでも検査する)
  const parsed = startRoundSchema.safeParse({ question, options, ownerUserId });
  const touched = question !== "" || options.some((option) => option !== "");

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (!parsed.success) return;
        void run(() => startRoundAction(state.table.id, parsed.data));
      }}
      className="flex flex-col gap-3"
    >
      <h2 className="text-xl font-bold">出題する</h2>

      <label className="text-sm text-slate-300" htmlFor="question">
        質問
      </label>
      <textarea
        id="question"
        value={question}
        onChange={(event) => setQuestion(event.target.value)}
        rows={2}
        maxLength={100}
        placeholder="例: 無人島に持っていきたいものは?"
        className={`${INPUT} py-2`}
      />

      <p className="text-sm text-slate-300">選択肢({OPTION_COUNT}個)</p>
      {options.map((option, index) => (
        <input
          key={index}
          aria-label={`選択肢${index + 1}`}
          value={option}
          onChange={(event) =>
            setOptions(
              options.map((old, i) => (i === index ? event.target.value : old)),
            )
          }
          maxLength={200}
          placeholder={`選択肢${index + 1}`}
          className={INPUT}
        />
      ))}

      <label className="text-sm text-slate-300" htmlFor="owner">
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

      {touched && !parsed.success && (
        <p className="text-sm text-slate-400">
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

/** これまでの合計点の順位。まだ点がなければ、参加者の一覧として表示する。 */
function Standings({ state }: { state: TableStateView }) {
  const rows = state.standings ?? [];
  const hasScores = rows.some((row) => row.total > 0);
  return (
    <section>
      <h2 className="mb-2 text-lg font-bold">
        {hasScores ? "ここまでの順位" : "参加者"}
      </h2>
      <ol className="divide-y divide-slate-800 rounded-xl bg-slate-900">
        {rows.map((row) => (
          <li
            key={row.userId}
            className="flex min-h-12 items-center gap-3 px-4"
          >
            {hasScores && (
              <span className="w-6 text-center font-bold text-amber-300">
                {row.rank}
              </span>
            )}
            <span className="min-w-0 flex-1 truncate">
              {row.displayName}
              {row.userId === state.me && (
                <span className="ml-1 text-xs text-slate-400">(自分)</span>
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
