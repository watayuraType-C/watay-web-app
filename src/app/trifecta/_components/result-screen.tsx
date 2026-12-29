/**
 * 結果の画面。全員の「これまでの合計 / 今回の獲得 / 新しい合計」を、新しい合計の降順で表示する。
 * 管理者には、「次のゲームへ」ボタンも表示する。
 */
"use client";

import type { RoundView, TableStateView } from "@/features/trifecta/state";
import { nextGameAction } from "../actions";
import { HIT_LABEL, KIND_LABEL } from "./labels";
import { ErrorMessage, PRIMARY_BUTTON } from "./ui";
import { useAction } from "@/components/game/use-action";

/**
 * 結果の一覧を表示する。
 */
export function ResultScreen({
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
  const { busy, error, run } = useAction(refresh);

  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-xl font-black">第{round.seq}問の結果</h2>

      <ol className="flex flex-col gap-2">
        {(round.results ?? []).map((row) => (
          <li
            key={row.userId}
            className={`tf-glass rounded-2xl px-3 py-3 ${
              row.userId === state.me
                ? "border-2 border-tf-accent bg-tf-accent/10"
                : ""
            }`}
          >
            <div className="flex items-center gap-3">
              <span className="w-7 text-center text-lg font-black text-tf-ink">
                {row.rank}
              </span>
              <span className="min-w-0 flex-1 truncate font-bold">
                {row.displayName}
              </span>
              <span className="text-xl font-black tabular-nums">
                {row.newTotal}点
              </span>
            </div>
            <p className="mt-1 pl-10 text-sm text-tf-muted">
              これまで {row.previousTotal}点 ／ 今回{" "}
              {row.kind === "SCORED"
                ? `+${row.points}点(${HIT_LABEL[row.hitType ?? "NONE"]})`
                : row.kind === "OWNER"
                  ? KIND_LABEL.OWNER
                  : `${KIND_LABEL[row.kind]}(0点)`}
            </p>
          </li>
        ))}
      </ol>

      {isAdmin && (
        <section className="flex flex-col gap-2 border-t border-tf-line pt-4">
          <button
            type="button"
            disabled={busy}
            onClick={() => void run(() => nextGameAction(state.table.id))}
            className={PRIMARY_BUTTON}
          >
            次のゲームへ
          </button>
          <ErrorMessage message={error} />
        </section>
      )}
    </div>
  );
}
