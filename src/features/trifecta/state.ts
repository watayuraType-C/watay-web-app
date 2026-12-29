/**
 * ポーリング用の「状態」を、閲覧者ごとに組み立てる。
 * DBに触れない純粋関数にして、ネタバレ防止(締め切り前に、オーナーや他人の選択を返さない)を、
 * DBなしでテストできるようにしている(docs/trifecta/game-flow.md)。
 *
 * 返す内容は、ここで「入れるもの」だけを組み立てる。画面で隠すのではなく、
 * そもそもレスポンスに入れないことで、ネタバレを防ぐ。メールアドレスは、材料にも含めない。
 */
import { topPicks, type HitType } from "./scoring";
import { toThemeId, type ThemeId } from "./themes";

/** オンラインとみなす、最後に状態を取りに来てからの時間(ミリ秒)。 */
export const ONLINE_WINDOW_MS = 30_000;

/** 表示名が無い人(Googleの名前が無い場合)に使う名前。 */
const FALLBACK_NAME = "名無し";

/** テーブルの段階。 */
export type Phase = "WAITING" | "ANSWERING" | "PRESENTING" | "REVEALED";

/** 回の状態。 */
export type RoundStatus = "OPEN" | "CLOSED" | "CANCELED";

/** DBから読んだ、組み立ての材料。 */
export type RawState = {
  table: { id: string; name: string; adminUserId: string; phase: Phase };
  /** メンバー。メールアドレスは、読み込まない。 */
  members: {
    userId: string;
    name: string | null;
    joinedAt: Date;
    lastSeenAt: Date;
  }[];
  /** 現在の回(`seq` が最大の回)。まだ無ければ null。 */
  round: {
    id: string;
    seq: number;
    question: string;
    options: string[];
    ownerUserId: string;
    /** カラーモードの名前(DBの値。定義にない値は、既定に戻して返す)。 */
    theme: string;
    status: RoundStatus;
    closedAt: Date | null;
    /** 回答公開で、枠を開けた参加者のID。 */
    openedUserIds: string[];
  } | null;
  /** 現在の回の、全員分の回答。 */
  picks: {
    userId: string;
    picks: number[];
    hitType: string | null;
    points: number | null;
  }[];
  /** 締め切り済みの全回の、ユーザーごとの合計点(現在の回を含む)。回答中は、渡さなくてよい。 */
  totals: Record<string, number>;
};

/** メンバーの、表示用の情報。 */
export type MemberView = {
  userId: string;
  displayName: string;
  online: boolean;
};

/**
 * 締め切り後の、メンバーの扱い。
 * OWNER=出題者(採点なし) / SCORED=採点済み / UNANSWERED=締め切り前に参加して未回答 / ABSENT=締め切り後に参加。
 */
export type ResultKind = "OWNER" | "SCORED" | "UNANSWERED" | "ABSENT";

/** 結果の1行(1人分)。 */
export type ResultRow = {
  userId: string;
  displayName: string;
  kind: ResultKind;
  picks: number[] | null;
  hitType: HitType | null;
  /** 今回の獲得点。出題者は null、未回答・不参加は 0。 */
  points: number | null;
  previousTotal: number;
  newTotal: number;
  /** 新しい合計の順位。同点は同じ順位。 */
  rank: number;
};

/** 回答公開の、参加者1人分。 */
export type PresenterView = {
  userId: string;
  displayName: string;
  /** 上位3つ。まだ開けていない人は null(中身を送らないことで、覗けないようにする)。 */
  picks: number[] | null;
};

/** 回の情報。回答中は「誰が回答済みか」と自分の選択だけ。締め切り後は、全員分の結果が加わる。 */
export type RoundView = {
  id: string;
  seq: number;
  question: string;
  options: string[];
  ownerUserId: string;
  status: "OPEN" | "CLOSED";
  /** 回答済みの人のID(選択の内容は含めない)。 */
  answeredUserIds: string[];
  /** 自分の選択。未回答なら null。 */
  myPicks: number[] | null;
  /** 締め切り後だけ。オーナーの3つ(正解)。 */
  ownerPicks: number[] | null;
  /** 締め切り後だけ。全員の結果(新しい合計の降順)。 */
  results: ResultRow[] | null;
  /** 回答公開中だけ。オーナー以外の回答者(名前の順)。 */
  presenters: PresenterView[] | null;
};

/** 出題待ちで見せる、現在の合計点。 */
export type StandingRow = {
  userId: string;
  displayName: string;
  total: number;
  rank: number;
};

/** 閲覧者に返す状態。 */
export type TableStateView = {
  table: { id: string; name: string; adminUserId: string; phase: Phase };
  /** 閲覧者自身のユーザーID。 */
  me: string;
  /**
   * 画面のカラーモード。現在(直前)の回のモードで、出題待ちの画面は、直前の回のモードを引き継ぐ。
   * まだ出題がなければ、既定のモード。秘密の情報ではないので、いつでも返す。
   */
  theme: ThemeId;
  members: MemberView[];
  /** 回答中と発表済みのときだけ。出題待ちと、中止のあとは null。 */
  round: RoundView | null;
  /** 出題待ちのときだけ。それ以外は null。 */
  standings: StandingRow[] | null;
};

/**
 * 点数の降順に並べて、同点は同じ順位(1, 1, 3 のように)を付ける。
 * 同点のときの並びは、名前の順(毎回、同じ並びになるようにするため)。
 */
function rankRows<T extends { displayName: string }>(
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

/**
 * 材料と閲覧者から、返す状態を組み立てる。
 * `now` は、オンライン判定の基準(テストで、時刻を固定するため、引数にしている)。
 */
export function buildTableState(
  raw: RawState,
  viewerId: string,
  now: Date,
): TableStateView {
  const nameOf = new Map(
    raw.members.map((m) => [m.userId, m.name?.trim() || FALLBACK_NAME]),
  );
  const displayName = (userId: string) => nameOf.get(userId) ?? FALLBACK_NAME;

  const members: MemberView[] = raw.members.map((m) => ({
    userId: m.userId,
    displayName: displayName(m.userId),
    online: now.getTime() - m.lastSeenAt.getTime() <= ONLINE_WINDOW_MS,
  }));

  const { phase } = raw.table;
  const round =
    raw.round && phase !== "WAITING" && raw.round.status !== "CANCELED"
      ? buildRoundView(raw, raw.round, viewerId, displayName)
      : null;

  // 合計点は、出題待ちでだけ返す(回答中は、他の人の状況がわかってしまうため、返さない)
  const standings =
    phase === "WAITING"
      ? rankRows(
          raw.members.map((m) => ({
            userId: m.userId,
            displayName: displayName(m.userId),
            total: raw.totals[m.userId] ?? 0,
          })),
          (row) => row.total,
        )
      : null;

  return {
    table: { ...raw.table },
    me: viewerId,
    theme: toThemeId(raw.round?.theme),
    members,
    round,
    standings,
  };
}

/** 現在の回の情報を組み立てる。締め切り前は、選択の内容を、自分のもの以外は入れない。 */
function buildRoundView(
  raw: RawState,
  round: NonNullable<RawState["round"]>,
  viewerId: string,
  displayName: (userId: string) => string,
): RoundView {
  const base = {
    id: round.id,
    seq: round.seq,
    question: round.question,
    options: round.options,
    ownerUserId: round.ownerUserId,
    answeredUserIds: raw.picks.map((p) => p.userId),
    // 自分の選択だけは、回答の変更画面に必要なので返す
    myPicks: raw.picks.find((p) => p.userId === viewerId)?.picks ?? null,
  };

  // 締め切り前(または、念のため、締め切り済み以外のすべて)は、ここで返す。選択も、点も入れない
  if (round.status !== "CLOSED") {
    return {
      ...base,
      status: "OPEN",
      ownerPicks: null,
      results: null,
      presenters: null,
    };
  }

  // 回答公開中は、正解も点も返さない(点がわかると、正解が推測できるため)
  if (raw.table.phase === "PRESENTING") {
    const presenters = raw.picks
      .filter((p) => p.userId !== round.ownerUserId)
      .map((p) => ({
        userId: p.userId,
        displayName: displayName(p.userId),
        picks: round.openedUserIds.includes(p.userId)
          ? topPicks(p.picks)
          : null,
      }))
      // 点の順などにすると正解が推測できるので、名前の順にする
      .sort((a, b) => a.displayName.localeCompare(b.displayName, "ja"));
    return {
      ...base,
      status: "CLOSED",
      ownerPicks: null,
      results: null,
      presenters,
    };
  }

  const closedAt = round.closedAt;
  const rows = raw.members.map((m): Omit<ResultRow, "rank"> => {
    const pick = raw.picks.find((p) => p.userId === m.userId);
    const total = raw.totals[m.userId] ?? 0;
    const common = { userId: m.userId, displayName: displayName(m.userId) };

    if (m.userId === round.ownerUserId) {
      return {
        ...common,
        kind: "OWNER",
        picks: pick?.picks ?? null,
        hitType: null,
        points: null,
        previousTotal: total,
        newTotal: total,
      };
    }
    if (pick) {
      const points = pick.points ?? 0;
      return {
        ...common,
        kind: "SCORED",
        picks: pick.picks,
        hitType: (pick.hitType as HitType | null) ?? "NONE",
        points,
        previousTotal: total - points,
        newTotal: total,
      };
    }
    // 回答がない人: 締め切り前に参加していれば未回答、締め切り後に参加したなら不参加
    const joinedBefore = closedAt !== null && m.joinedAt <= closedAt;
    return {
      ...common,
      kind: joinedBefore ? "UNANSWERED" : "ABSENT",
      picks: null,
      hitType: null,
      points: 0,
      previousTotal: total,
      newTotal: total,
    };
  });

  return {
    ...base,
    status: "CLOSED",
    ownerPicks:
      raw.picks.find((p) => p.userId === round.ownerUserId)?.picks ?? null,
    results: rankRows(rows, (row) => row.newTotal),
    presenters: null,
  };
}
