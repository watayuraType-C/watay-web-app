/**
 * RANKITO のテーブル(`rankito_*`)の読み書き。DBは、このファイルからだけ操作する。
 * 呼び出す側(Server Action と API)が、ログインと機能の権限を確認したあとに使う。
 * ここでは、「テーブルのメンバーか」「管理者か」「今の状態で、その操作をしてよいか」を確認する。
 * `userId` には、必ず `auth()` で確認したログイン中のユーザーのIDを渡す。
 *
 * 状態を変える処理は、すべて、トランザクション(まとめて成功か失敗かにする処理)の最初に、
 * テーブルの行をロックする。同じテーブルの操作が1つずつ順番に進むので、
 * 「確定と同時に、たとえが書き換わる」「二重にめくる」といったことが起きない。
 */
import { prisma } from "@/lib/prisma";
import { Prisma } from "@/generated/prisma/client";
import { tableNameSchema } from "@/features/game/schema";
import { dealNumbers, judgeOrder, shuffle } from "./cards";
import {
  hintSchema,
  MAX_MEMBERS,
  orderSchema,
  startRoundSchema,
  type StartRoundInput,
} from "./schema";
import {
  buildRankitoState,
  type Phase,
  type RankitoStateView,
  type RawState,
} from "./state";

/** `last_seen_at` を更新する最短の間隔(ミリ秒)。DBへの書き込みを減らすため。 */
export const LAST_SEEN_UPDATE_MS = 15_000;

/** 操作の失敗の種類。 */
export type RankitoErrorCode =
  | "NOT_MEMBER"
  | "NOT_ADMIN"
  | "NOT_PLAYER"
  | "TABLE_FULL"
  | "INVALID_STATE"
  | "INVALID_ORDER"
  | "HINT_MISSING"
  | "NOT_FOUND";

/** 操作できなかった理由を表す例外。`message` は、画面に表示できる日本語。 */
export class RankitoError extends Error {
  constructor(
    readonly code: RankitoErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "RankitoError";
  }
}

/** トランザクションの中で使う、Prisma Client の型。 */
type Tx = Prisma.TransactionClient;

/** そのテーブルの行をロックする(他の操作を待たせる)。 */
async function lockTable(tx: Tx, tableId: string) {
  await tx.$queryRaw`SELECT id FROM rankito_tables WHERE id = ${tableId} FOR UPDATE`;
}

/** そのユーザーが、テーブルのメンバーであることを確かめる。 */
async function requireMember(tx: Tx, tableId: string, userId: string) {
  const member = await tx.rankitoMember.findUnique({
    where: { tableId_userId: { tableId, userId } },
  });
  if (!member) {
    throw new RankitoError(
      "NOT_MEMBER",
      "このテーブルのメンバーではありません",
    );
  }
  return member;
}

/** テーブルを読み、そのユーザーが管理者であることを確かめる。 */
async function requireAdmin(tx: Tx, tableId: string, userId: string) {
  const table = await tx.rankitoTable.findUnique({ where: { id: tableId } });
  if (!table) {
    throw new RankitoError("NOT_FOUND", "テーブルが見つかりません");
  }
  await requireMember(tx, tableId, userId);
  if (table.adminUserId !== userId) {
    throw new RankitoError("NOT_ADMIN", "管理者だけができる操作です");
  }
  return table;
}

/** テーブルが、その段階であることを確かめる。違えば `message` のエラーにする。 */
function requirePhase(table: { phase: string }, phase: Phase, message: string) {
  if (table.phase !== phase) throw new RankitoError("INVALID_STATE", message);
}

/** テーブルの段階を変える。 */
async function setPhase(tx: Tx, tableId: string, phase: Phase) {
  await tx.rankitoTable.update({ where: { id: tableId }, data: { phase } });
}

/** 現在の回(`seq` が最大の回)を、カードつきで読む。 */
function currentRound(tx: Tx, tableId: string) {
  return tx.rankitoRound.findFirstOrThrow({
    where: { tableId },
    orderBy: { seq: "desc" },
    include: { cards: true },
  });
}

/** 並びが、今回の参加者全員を、ちょうど1回ずつ含むことを確かめる。 */
function requireSamePlayers(order: string[], cards: { userId: string }[]) {
  const players = new Set(cards.map((card) => card.userId));
  const valid =
    order.length === players.size &&
    new Set(order).size === order.length &&
    order.every((id) => players.has(id));
  if (!valid) {
    throw new RankitoError("INVALID_ORDER", "並びが正しくありません");
  }
}

/**
 * 出題待ちのテーブルの管理者であることを確かめる。AIによる下書き(費用がかかる)の前に使う。
 */
export async function assertCanDraft(userId: string, tableId: string) {
  await prisma.$transaction(async (tx) => {
    const table = await requireAdmin(tx, tableId, userId);
    requirePhase(table, "WAITING", "出題待ちのときだけ、お題を考えられます");
  });
}

/**
 * テーブルのメンバーにする(すでにメンバーなら、何もしない)。
 * 人数の確認と追加の間に、他の人が入って上限を超えないように、テーブルの行をロックする。
 */
async function addMember(tx: Tx, tableId: string, userId: string) {
  await lockTable(tx, tableId);
  const member = await tx.rankitoMember.findUnique({
    where: { tableId_userId: { tableId, userId } },
  });
  if (member) return;

  const count = await tx.rankitoMember.count({ where: { tableId } });
  if (count >= MAX_MEMBERS) {
    throw new RankitoError("TABLE_FULL", "このテーブルは満員です");
  }
  await tx.rankitoMember.create({ data: { tableId, userId } });
}

/** 参加リンク(テーブルのID)から、既存のテーブルに参加する。無ければ、作らずにエラーにする。 */
export async function joinTableById(userId: string, tableId: string) {
  return prisma.$transaction(async (tx) => {
    const table = await tx.rankitoTable.findUnique({ where: { id: tableId } });
    if (!table) {
      throw new RankitoError("NOT_FOUND", "テーブルが見つかりません");
    }
    await addMember(tx, table.id, userId);
    return { tableId: table.id };
  });
}

/** 名前のテーブルに入る。無ければ新しく作り、作った人が管理者になる。 */
export async function joinOrCreateTable(userId: string, rawName: string) {
  const name = tableNameSchema.parse(rawName);

  // 同時に同じ名前で作ろうとすると、一意制約(P2002)で片方が失敗する。やり直せば、参加として処理される
  for (let attempt = 0; ; attempt++) {
    try {
      return await prisma.$transaction(async (tx) => {
        const existing = await tx.rankitoTable.findUnique({ where: { name } });
        if (existing) {
          await addMember(tx, existing.id, userId);
          return { tableId: existing.id };
        }
        const table = await tx.rankitoTable.create({
          data: { name, adminUserId: userId, members: { create: { userId } } },
        });
        return { tableId: table.id };
      });
    } catch (error) {
      const isConflict =
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002";
      if (!isConflict || attempt >= 2) throw error;
    }
  }
}

/** そのユーザーが、テーブルのメンバーかを返す。ゲーム画面を開く前の確認に使う。 */
export async function isTableMember(
  userId: string,
  tableId: string,
): Promise<boolean> {
  const member = await prisma.rankitoMember.findUnique({
    where: { tableId_userId: { tableId, userId } },
  });
  return member !== null;
}

/**
 * ポーリング用の状態を返す。閲覧者のメンバー確認と、`last_seen_at` の更新も、ここで行う。
 * どの内容を返すかは、`buildRankitoState` が決める(ネタバレ防止)。
 */
export async function getTableState(
  userId: string,
  tableId: string,
  now = new Date(),
): Promise<RankitoStateView> {
  const member = await requireMember(prisma, tableId, userId);

  // 前回の更新から15秒以上たったときだけ書く(2秒ごとの取得のたびには、書かない)
  if (now.getTime() - member.lastSeenAt.getTime() >= LAST_SEEN_UPDATE_MS) {
    await prisma.rankitoMember.update({
      where: { tableId_userId: { tableId, userId } },
      data: { lastSeenAt: now },
    });
  }

  // 読み取りの途中で状態が変わって、つじつまが合わなくならないように、同じ時点のデータを読む
  const raw = await prisma.$transaction(
    async (tx): Promise<RawState> => {
      const table = await tx.rankitoTable.findUniqueOrThrow({
        where: { id: tableId },
        include: {
          // 名前だけを読む。メールアドレスは、読み込まない
          members: { include: { user: { select: { name: true } } } },
        },
      });
      const round = await tx.rankitoRound.findFirst({
        where: { tableId },
        orderBy: { seq: "desc" },
        include: {
          cards: { select: { userId: true, number: true, hint: true } },
        },
      });
      // 合計点は、返す段階のときだけ集計する
      const needsTotals =
        table.phase === "WAITING" || table.phase === "FINISHED";
      const sums = needsTotals
        ? await tx.rankitoCard.groupBy({
            by: ["userId"],
            where: { round: { tableId, status: "CLOSED" } },
            _sum: { point: true },
          })
        : [];

      return {
        table: {
          id: table.id,
          name: table.name,
          adminUserId: table.adminUserId,
          phase: table.phase as Phase,
        },
        members: table.members.map((m) => ({
          userId: m.userId,
          name: m.user.name,
          joinedAt: m.joinedAt,
          // 自分の分は、更新を省いたときも、今の時刻として扱う(自分がオフラインに見えないように)
          lastSeenAt: m.userId === userId ? now : m.lastSeenAt,
        })),
        round,
        cards: round?.cards ?? [],
        totals: Object.fromEntries(
          sums.map((row) => [row.userId, row._sum.point ?? 0]),
        ),
      };
    },
    { isolationLevel: "RepeatableRead" },
  );

  return buildRankitoState(raw, userId, now);
}

/** 開始する(管理者だけ)。選んだ人に数字を配り、テーブルを「相談」にする。 */
export async function startRound(
  userId: string,
  tableId: string,
  input: StartRoundInput,
) {
  const { playerIds, ...content } = startRoundSchema.parse(input);

  await prisma.$transaction(async (tx) => {
    await lockTable(tx, tableId);
    const table = await requireAdmin(tx, tableId, userId);
    requirePhase(table, "WAITING", "いまは、開始できません");

    const memberCount = await tx.rankitoMember.count({
      where: { tableId, userId: { in: playerIds } },
    });
    if (memberCount !== playerIds.length) {
      throw new RankitoError(
        "NOT_MEMBER",
        "今回遊ぶ人は、メンバーから選んでください",
      );
    }

    const last = await tx.rankitoRound.aggregate({
      where: { tableId },
      _max: { seq: true },
    });
    const numbers = dealNumbers(playerIds.length);
    await tx.rankitoRound.create({
      data: {
        ...content,
        tableId,
        seq: (last._max.seq ?? 0) + 1,
        // 最初の並びは、数字と無関係に混ぜる(並びから、数字を推測されないように)
        orderedUserIds: shuffle(playerIds),
        cards: {
          create: playerIds.map((id, i) => ({
            userId: id,
            number: numbers[i],
          })),
        },
      },
    });
    await setPhase(tx, tableId, "TALKING");
  });
}

/** 自分のたとえを保存する(今回の参加者だけ)。確定まで、何度でも上書きできる。 */
export async function saveHint(
  userId: string,
  tableId: string,
  rawHint: string,
) {
  const hint = hintSchema.parse(rawHint);

  await prisma.$transaction(async (tx) => {
    await lockTable(tx, tableId);
    await requireMember(tx, tableId, userId);
    const table = await tx.rankitoTable.findUniqueOrThrow({
      where: { id: tableId },
    });
    requirePhase(table, "TALKING", "いまは、たとえを書けません");
    const round = await currentRound(tx, tableId);
    if (!round.cards.some((card) => card.userId === userId)) {
      throw new RankitoError("NOT_PLAYER", "今回の参加者ではありません");
    }
    await tx.rankitoCard.update({
      where: { roundId_userId: { roundId: round.id, userId } },
      data: { hint },
    });
  });
}

/** カードを並べ替える(管理者だけ)。並び全体を受け取る。 */
export async function reorderCards(
  userId: string,
  tableId: string,
  rawOrder: string[],
) {
  const order = orderSchema.parse(rawOrder);

  await prisma.$transaction(async (tx) => {
    await lockTable(tx, tableId);
    const table = await requireAdmin(tx, tableId, userId);
    requirePhase(table, "TALKING", "いまは、並べ替えられません");
    const round = await currentRound(tx, tableId);
    requireSamePlayers(order, round.cards);
    await tx.rankitoRound.update({
      where: { id: round.id },
      data: { orderedUserIds: order },
    });
  });
}

/**
 * 並びを確定して、採点する(管理者だけ)。全員がたとえを書くまでは、確定できない。
 * 管理者の画面に見えている並びを受け取る(直前の並べ替えの保存に失敗していても、見えたとおりに確定するため)。
 */
export async function confirmOrder(
  userId: string,
  tableId: string,
  rawOrder: string[],
) {
  const order = orderSchema.parse(rawOrder);

  await prisma.$transaction(async (tx) => {
    await lockTable(tx, tableId);
    const table = await requireAdmin(tx, tableId, userId);
    requirePhase(table, "TALKING", "いまは、確定できません");
    const round = await currentRound(tx, tableId);
    requireSamePlayers(order, round.cards);
    if (round.cards.some((card) => card.hint === null)) {
      throw new RankitoError(
        "HINT_MISSING",
        "全員がたとえを書くまで、確定できません",
      );
    }

    const numberOf = new Map(round.cards.map((c) => [c.userId, c.number]));
    const judgements = judgeOrder(order.map((id) => numberOf.get(id)!));
    for (const [index, id] of order.entries()) {
      await tx.rankitoCard.update({
        where: { roundId_userId: { roundId: round.id, userId: id } },
        data: { point: judgements[index].point },
      });
    }
    await tx.rankitoRound.update({
      where: { id: round.id },
      data: { orderedUserIds: order, status: "CLOSED" },
    });
    await setPhase(tx, tableId, "REVEALING");
  });
}

/** このゲームを中止する(管理者だけ。相談中だけ)。採点せず、出題待ちに戻る。 */
export async function cancelRound(userId: string, tableId: string) {
  await prisma.$transaction(async (tx) => {
    await lockTable(tx, tableId);
    const table = await requireAdmin(tx, tableId, userId);
    requirePhase(table, "TALKING", "いまは、中止できません");
    const round = await currentRound(tx, tableId);
    await tx.rankitoRound.update({
      where: { id: round.id },
      data: { status: "CANCELED" },
    });
    await setPhase(tx, tableId, "WAITING");
  });
}

/**
 * 次の1枚をめくる(管理者だけ)。最後の1枚なら、「結果」に進む。
 * `seenCount` は、画面が知っている、開いた枚数。いまの枚数と違えば、何もしない(連打で、2枚めくれないように)。
 */
export async function revealNext(
  userId: string,
  tableId: string,
  seenCount: number,
) {
  await prisma.$transaction(async (tx) => {
    await lockTable(tx, tableId);
    const table = await requireAdmin(tx, tableId, userId);
    // 最後の1枚を連打したときは、すでに「結果」になっている。失敗ではないので、エラーにしない
    if (table.phase === "FINISHED") return;
    requirePhase(table, "REVEALING", "いまは、めくれません");
    const round = await currentRound(tx, tableId);
    if (round.revealedCount !== seenCount) return;

    const revealedCount = round.revealedCount + 1;
    await tx.rankitoRound.update({
      where: { id: round.id },
      data: { revealedCount },
    });
    if (revealedCount >= round.orderedUserIds.length) {
      await setPhase(tx, tableId, "FINISHED");
    }
  });
}

/** 次のゲームへ進む(管理者だけ)。結果のテーブルを、出題待ちに戻す。 */
export async function nextGame(userId: string, tableId: string) {
  await prisma.$transaction(async (tx) => {
    await lockTable(tx, tableId);
    const table = await requireAdmin(tx, tableId, userId);
    requirePhase(table, "FINISHED", "いまは、次のゲームへ進めません");
    await setPhase(tx, tableId, "WAITING");
  });
}

/**
 * 管理者を変更する。現在の管理者でなくても、メンバーなら誰でもできる(管理者がオフラインでも進められるように)。
 * 変更先は、そのテーブルのメンバーだけ。
 */
export async function changeAdmin(
  userId: string,
  tableId: string,
  newAdminUserId: string,
) {
  await prisma.$transaction(async (tx) => {
    await lockTable(tx, tableId);
    await requireMember(tx, tableId, userId);
    const target = await tx.rankitoMember.findUnique({
      where: { tableId_userId: { tableId, userId: newAdminUserId } },
    });
    if (!target) {
      throw new RankitoError(
        "NOT_MEMBER",
        "管理者は、メンバーから選んでください",
      );
    }
    await tx.rankitoTable.update({
      where: { id: tableId },
      data: { adminUserId: newAdminUserId },
    });
  });
}
