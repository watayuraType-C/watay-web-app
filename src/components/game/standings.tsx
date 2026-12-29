/**
 * テーブルの合計点の順位。
 */
import type { StandingRow } from "@/features/game/members";
import { CARD } from "./ui";

/** これまでの合計点の順位。まだ点がなければ、参加者の一覧として表示する。 */
export function Standings({
  rows,
  me,
}: {
  rows: StandingRow[];
  /** 閲覧者自身のユーザーID。 */
  me: string;
}) {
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
              {row.userId === me && (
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
