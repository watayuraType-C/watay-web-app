/**
 * ポーリング用の「状態」を、閲覧者ごとに組み立てる。
 * DBに触れない純粋関数にして、ネタバレ防止(開くまで、他の人の数字を返さない)を、DBなしでテストできるようにしている。
 * 画面で隠すのではなく、そもそもレスポンスに入れない(docs/rankito/game-flow.md)。
 */
import {
  buildStandings,
  FALLBACK_NAME,
  toMemberViews,
  type MemberView,
  type RawMember,
  type StandingRow,
} from "@/features/game/members";
import { toThemeId, type ThemeId } from "@/features/rankito/themes";
import { judgeOrder } from "./cards";

/** テーブルの段階。出題待ち / 相談 / めくり中 / 結果。 */
export type Phase = "WAITING" | "TALKING" | "REVEALING" | "FINISHED";

/** 回の状態。相談中 / 確定済み / 中止。 */
export type RoundStatus = "OPEN" | "CLOSED" | "CANCELED";

/** DBから読んだ、組み立ての材料。 */
export type RawState = {
  table: { id: string; name: string; adminUserId: string; phase: Phase };
  members: RawMember[];
  /** 現在の回(`seq` が最大の回)。まだ無ければ null。 */
  round: {
    id: string;
    seq: number;
    topic: string;
    lowLabel: string;
    highLabel: string;
    /** カラーモードの名前(DBの値。定義にない値は、既定に戻して返す)。 */
    theme: string;
    /** カードの並び。小さい側が先頭。 */
    orderedUserIds: string[];
    revealedCount: number;
  } | null;
  /** 現在の回のカード。 */
  cards: { userId: string; number: number; hint: string | null }[];
  /** 確定済みの全回の、ユーザーごとの合計点。 */
  totals: Record<string, number>;
};

/** カード1枚。 */
export type CardView = {
  userId: string;
  displayName: string;
  /** たとえ。まだ書いていなければ null。 */
  hint: string | null;
  /** 数字。開くまでは null(自分のカードも同じ。自分の数字は `myNumber` で返す)。 */
  number: number | null;
  /** 正しい順位と、獲得点。結果の段階だけ。 */
  result: { correctRank: number; point: number } | null;
};

/** 回の情報。 */
export type RoundView = {
  id: string;
  seq: number;
  topic: string;
  lowLabel: string;
  highLabel: string;
  /** いまの並びの順のカード(小さい側が先頭)。 */
  cards: CardView[];
  /** 自分に配られた数字。今回の参加者でなければ null。 */
  myNumber: number | null;
  revealedCount: number;
};

/** 閲覧者に返す状態。 */
export type RankitoStateView = {
  table: RawState["table"];
  /** 閲覧者自身のユーザーID。 */
  me: string;
  /** 画面のカラーモード。出題待ちは、直前の回のモードを引き継ぐ。 */
  theme: ThemeId;
  members: MemberView[];
  /** 出題待ちのときは null。 */
  round: RoundView | null;
  /** 合計点の順位。出題待ちと、結果のときだけ(めくり終わる前に返すと、今回の点が分かってしまうため)。 */
  standings: StandingRow[] | null;
};

/**
 * 材料と閲覧者から、返す状態を組み立てる。
 * `now` は、オンライン判定の基準(テストで、時刻を固定するため、引数にしている)。
 */
export function buildRankitoState(
  raw: RawState,
  viewerId: string,
  now: Date,
): RankitoStateView {
  const members = toMemberViews(raw.members, now);
  const { phase } = raw.table;

  return {
    table: { ...raw.table },
    me: viewerId,
    theme: toThemeId(raw.round?.theme),
    members,
    round:
      raw.round && phase !== "WAITING"
        ? buildRoundView(raw, raw.round, viewerId, members)
        : null,
    standings:
      phase === "WAITING" || phase === "FINISHED"
        ? buildStandings(members, raw.totals)
        : null,
  };
}

/** 現在の回の情報を組み立てる。数字は、開いた分だけを入れる。 */
function buildRoundView(
  raw: RawState,
  round: NonNullable<RawState["round"]>,
  viewerId: string,
  members: MemberView[],
): RoundView {
  const { phase } = raw.table;
  // 相談中は、開いた枚数の値によらず、必ず0枚として扱う(念のための、二重の安全装置)
  const openCount =
    phase === "FINISHED"
      ? round.orderedUserIds.length
      : phase === "REVEALING"
        ? round.revealedCount
        : 0;

  const cardOf = new Map(raw.cards.map((card) => [card.userId, card]));
  const ordered = round.orderedUserIds.flatMap(
    (userId) => cardOf.get(userId) ?? [],
  );
  const judgements =
    phase === "FINISHED" ? judgeOrder(ordered.map((c) => c.number)) : null;

  return {
    id: round.id,
    seq: round.seq,
    topic: round.topic,
    lowLabel: round.lowLabel,
    highLabel: round.highLabel,
    cards: ordered.map((card, index) => ({
      userId: card.userId,
      displayName:
        members.find((m) => m.userId === card.userId)?.displayName ??
        FALLBACK_NAME,
      hint: card.hint,
      number: index < openCount ? card.number : null,
      result: judgements?.[index] ?? null,
    })),
    myNumber: cardOf.get(viewerId)?.number ?? null,
    revealedCount: openCount,
  };
}
