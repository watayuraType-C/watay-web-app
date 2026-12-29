/**
 * ゲームのメンバーと順位の、表示用の組み立て。DBに触れない純粋関数だけを置く。
 */

/** オンラインとみなす、最後に状態を取りに来てからの時間(ミリ秒)。 */
export const ONLINE_WINDOW_MS = 30_000;

/** 表示名が無い人(Googleの名前が無い場合)に使う名前。 */
export const FALLBACK_NAME = "名無し";

/** DBから読んだメンバー。メールアドレスは、読み込まない。 */
export type RawMember = {
  userId: string;
  name: string | null;
  joinedAt: Date;
  lastSeenAt: Date;
};

/** メンバーの、表示用の情報。 */
export type MemberView = {
  userId: string;
  displayName: string;
  online: boolean;
};

/** 合計点の順位の1行。 */
export type StandingRow = {
  userId: string;
  displayName: string;
  total: number;
  rank: number;
};

/** メンバーを、表示用の情報にする。`now` は、オンライン判定の基準。 */
export function toMemberViews(members: RawMember[], now: Date): MemberView[] {
  return members.map((m) => ({
    userId: m.userId,
    displayName: m.name?.trim() || FALLBACK_NAME,
    online: now.getTime() - m.lastSeenAt.getTime() <= ONLINE_WINDOW_MS,
  }));
}

/**
 * 点数の降順に並べて、同点は同じ順位(1, 1, 3 のように)を付ける。
 * 同点のときの並びは、名前の順(毎回、同じ並びになるようにするため)。
 */
export function rankRows<T extends { displayName: string }>(
  rows: T[],
  score: (row: T) => number,
): (T & { rank: number })[] {
  const sorted = [...rows].sort(
    (a, b) =>
      score(b) - score(a) || a.displayName.localeCompare(b.displayName, "ja"),
  );
  return sorted.map((row, index) => {
    // 直前の人と同点なら、同じ順位にする
    const first = sorted.findIndex((other) => score(other) === score(row));
    return { ...row, rank: first === index ? index + 1 : first + 1 };
  });
}

/** メンバー全員の、合計点の順位を作る。 */
export function buildStandings(
  members: MemberView[],
  totals: Record<string, number>,
): StandingRow[] {
  return rankRows(
    members.map(({ userId, displayName }) => ({
      userId,
      displayName,
      total: totals[userId] ?? 0,
    })),
    (row) => row.total,
  );
}
