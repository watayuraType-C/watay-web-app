/**
 * trifecta のテーブル(`trifecta_*`)の読み書き。DBは、このファイルからだけ操作する。
 * 呼び出す側(Server Action と API)が、ログインと機能の権限を確認したあとに使う。
 * ここでは、「テーブルのメンバーか」「管理者か」「今の状態で、その操作をしてよいか」を確認する。
 * `userId` には、必ず `auth()` で確認したログイン中のユーザーのIDを渡す。
 *
 * 同時に操作が重なっても壊れないように、状態を変える処理は、トランザクション
 * (まとめて成功か失敗かにする処理)の中で、行をロック(他の処理を待たせる)して行う。
 */
import { prisma } from "@/lib/prisma";
import { Prisma } from "@/generated/prisma/client";
import {
  MAX_MEMBERS,
  picksSchema,
  startRoundSchema,
  tableNameSchema,
  type StartRoundInput,
} from "./schema";
import { scorePicks, topPicks } from "./scoring";
import {
  buildTableState,
  type Phase,
  type RawState,
  type RoundStatus,
  type TableStateView,
} from "./state";

/** `last_seen_at` を更新する最短の間隔(ミリ秒)。DBへの書き込みを減らすため。 */
export const LAST_SEEN_UPDATE_MS = 15_000;

/** 画面に、そのまま表示してよい、操作の失敗の種類。 */
export type TrifectaErrorCode =
  | "NOT_MEMBER"
  | "NOT_ADMIN"
  | "TABLE_FULL"
  | "INVALID_STATE"
  | "OWNER_NOT_ANSWERED"
  | "OWNER_ANSWERED"
  | "NOT_FOUND";

/** 操作できなかった理由を表す例外。`message` は、画面に表示できる日本語。 */
export class TrifectaError extends Error {
  constructor(
    readonly code: TrifectaErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "TrifectaError";
  }
}

/** トランザクションの中で使う、Prisma Client の型。 */
type Tx = Prisma.TransactionClient;

/**
 * そのテーブルの行をロックする。同じテーブルへの、参加・出題・次のゲームなどが、同時に走らないようにする。
 */
async function lockTable(tx: Tx, tableId: string) {
  await tx.$queryRaw`SELECT id FROM trifecta_tables WHERE id = ${tableId} FOR UPDATE`;
}

/** ロックして読んだ、現在の回。 */
type LockedRound = {
  id: string;
  status: RoundStatus;
  ownerUserId: string;
};

/**
 * 現在の回(`seq` が最大の回)の行を、ロックして読む。無ければ null。
 * `mode` が "update" なら、他の処理(回答の保存を含む)の完了を待ち、終わるまで他を待たせる(締め切り・中止用)。
 * "share" なら、締め切りだけを待たせ、回答の保存どうしは、待たせない(回答の保存用)。
 */
async function lockCurrentRound(
  tx: Tx,
  tableId: string,
  mode: "update" | "share",
): Promise<LockedRound | null> {
  const lock =
    mode === "update" ? Prisma.sql`FOR UPDATE` : Prisma.sql`FOR SHARE`;
  const rows = await tx.$queryRaw<LockedRound[]>`
    SELECT id, status, owner_user_id AS "ownerUserId"
    FROM trifecta_rounds
    WHERE table_id = ${tableId}
    ORDER BY seq DESC
    LIMIT 1
    ${lock}`;
  return rows[0] ?? null;
}

/** そのユーザーが、テーブルのメンバーであることを確かめる。 */
async function requireMember(tx: Tx, tableId: string, userId: string) {
  const member = await tx.trifectaMember.findUnique({
    where: { tableId_userId: { tableId, userId } },
  });
  if (!member) {
    throw new TrifectaError(
      "NOT_MEMBER",
      "このテーブルのメンバーではありません",
    );
  }
  return member;
}

/** テーブルを読み、そのユーザーが管理者であることを確かめる。 */
async function requireAdmin(tx: Tx, tableId: string, userId: string) {
  const table = await tx.trifectaTable.findUnique({ where: { id: tableId } });
  if (!table) {
    throw new TrifectaError("NOT_FOUND", "テーブルが見つかりません");
  }
  await requireMember(tx, tableId, userId);
  if (table.adminUserId !== userId) {
    throw new TrifectaError("NOT_ADMIN", "管理者だけができる操作です");
  }
  return table;
}

/**
 * そのユーザーが、出題待ち(`WAITING`)のテーブルの管理者であることを確かめる。
 * AIによる出題の下書きなど、状態を変えない、管理者だけの操作の前に使う。
 */
export async function assertCanDraft(userId: string, tableId: string) {
  await prisma.$transaction(async (tx) => {
    const table = await requireAdmin(tx, tableId, userId);
    if (table.phase !== "WAITING") {
      throw new TrifectaError(
        "INVALID_STATE",
        "出題待ちのときだけ、問題を考えられます",
      );
    }
  });
}

/**
 * テーブルのメンバーにする(すでにメンバーなら、何もしない)。上限(30人)を超えるなら、満員のエラーにする。
 * 人数の確認と追加の間に、他の人が入らないように、テーブルの行をロックする。
 */
async function addMember(
  tx: Prisma.TransactionClient,
  tableId: string,
  userId: string,
) {
  await lockTable(tx, tableId);
  const member = await tx.trifectaMember.findUnique({
    where: { tableId_userId: { tableId, userId } },
  });
  if (member) return;

  const count = await tx.trifectaMember.count({ where: { tableId } });
  if (count >= MAX_MEMBERS) {
    throw new TrifectaError("TABLE_FULL", "このテーブルは満員です");
  }
  await tx.trifectaMember.create({ data: { tableId, userId } });
}

/**
 * 参加リンク(テーブルのID)から、既存のテーブルに参加する。
 * 名前では新しいテーブルを作ってしまうので、リンクからは作らない(無ければ「見つからない」)。
 */
export async function joinTableById(userId: string, tableId: string) {
  return prisma.$transaction(async (tx) => {
    const table = await tx.trifectaTable.findUnique({ where: { id: tableId } });
    if (!table) {
      throw new TrifectaError("NOT_FOUND", "テーブルが見つかりません");
    }
    await addMember(tx, table.id, userId);
    return { tableId: table.id };
  });
}

/**
 * 名前のテーブルに入る。無ければ新しく作り、作った人が管理者になる。
 * すでにメンバーなら、何もせず、そのテーブルを返す。
 * 返す `created` は、新しく作ったかどうか。
 */
export async function joinOrCreateTable(userId: string, rawName: string) {
  const name = tableNameSchema.parse(rawName);

  // 同時に同じ名前で作ろうとすると、一意制約(P2002)で片方が失敗する。やり直せば、参加として処理される
  for (let attempt = 0; ; attempt++) {
    try {
      return await prisma.$transaction(async (tx) => {
        const existing = await tx.trifectaTable.findUnique({ where: { name } });
        if (!existing) {
          const table = await tx.trifectaTable.create({
            data: {
              name,
              adminUserId: userId,
              members: { create: { userId } },
            },
          });
          return { tableId: table.id, created: true };
        }

        await addMember(tx, existing.id, userId);
        return { tableId: existing.id, created: false };
      });
    } catch (error) {
      const isConflict =
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002";
      if (!isConflict || attempt >= 2) throw error;
    }
  }
}

/**
 * そのユーザーが、テーブルのメンバーかを返す。ゲーム画面を開く前の確認に使う。
 */
export async function isTableMember(
  userId: string,
  tableId: string,
): Promise<boolean> {
  const member = await prisma.trifectaMember.findUnique({
    where: { tableId_userId: { tableId, userId } },
  });
  return member !== null;
}

/**
 * ポーリング用の状態を返す。閲覧者のメンバー確認と、`last_seen_at` の更新も、ここで行う。
 * どの内容を返すかは、`buildTableState` が決める(ネタバレ防止)。
 */
export async function getTableState(
  userId: string,
  tableId: string,
  now = new Date(),
): Promise<TableStateView> {
  const member = await prisma.trifectaMember.findUnique({
    where: { tableId_userId: { tableId, userId } },
  });
  if (!member) {
    throw new TrifectaError(
      "NOT_MEMBER",
      "このテーブルのメンバーではありません",
    );
  }

  // 前回の更新から15秒以上たったときだけ書く(2秒ごとの取得のたびには、書かない)
  if (now.getTime() - member.lastSeenAt.getTime() >= LAST_SEEN_UPDATE_MS) {
    await prisma.trifectaMember.update({
      where: { tableId_userId: { tableId, userId } },
      data: { lastSeenAt: now },
    });
  }

  // 複数の読み取りで、途中で状態が変わって、つじつまが合わなくならないように、
  // 同じ時点のデータ(スナップショット)を読む
  const raw = await prisma.$transaction(
    async (tx): Promise<RawState> => {
      const table = await tx.trifectaTable.findUniqueOrThrow({
        where: { id: tableId },
        include: {
          // 名前だけを読む。メールアドレスは、読み込まない
          members: { include: { user: { select: { name: true } } } },
        },
      });
      const round = await tx.trifectaRound.findFirst({
        where: { tableId },
        orderBy: { seq: "desc" },
      });
      const picks = round
        ? await tx.trifectaPick.findMany({ where: { roundId: round.id } })
        : [];
      // 回答中は、合計点を使わないので、読まない
      const sums =
        table.phase === "ANSWERING"
          ? []
          : await tx.trifectaPick.groupBy({
              by: ["userId"],
              where: { round: { tableId, status: "CLOSED" } },
              _sum: { points: true },
            });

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
        round: round && {
          id: round.id,
          seq: round.seq,
          question: round.question,
          options: round.options as string[],
          ownerUserId: round.ownerUserId,
          theme: round.theme,
          status: round.status as RoundStatus,
          closedAt: round.closedAt,
          openedUserIds: round.openedUserIds,
        },
        picks: picks.map((p) => ({
          userId: p.userId,
          picks: p.picks,
          hitType: p.hitType,
          points: p.points,
        })),
        totals: Object.fromEntries(
          sums.map((row) => [row.userId, row._sum.points ?? 0]),
        ),
      };
    },
    { isolationLevel: "RepeatableRead" },
  );

  return buildTableState(raw, userId, now);
}

/**
 * 出題する(管理者だけ)。回を作り、テーブルを「回答中」にする。
 */
export async function startRound(
  userId: string,
  tableId: string,
  input: StartRoundInput,
) {
  const data = startRoundSchema.parse(input);

  return prisma.$transaction(async (tx) => {
    await lockTable(tx, tableId);
    const table = await requireAdmin(tx, tableId, userId);
    if (table.phase !== "WAITING") {
      throw new TrifectaError("INVALID_STATE", "いまは、出題できません");
    }
    // オーナーは、このテーブルのメンバーから選ぶ
    const owner = await tx.trifectaMember.findUnique({
      where: { tableId_userId: { tableId, userId: data.ownerUserId } },
    });
    if (!owner) {
      throw new TrifectaError(
        "NOT_MEMBER",
        "オーナーは、メンバーから選んでください",
      );
    }

    const last = await tx.trifectaRound.aggregate({
      where: { tableId },
      _max: { seq: true },
    });
    const round = await tx.trifectaRound.create({
      data: {
        tableId,
        seq: (last._max.seq ?? 0) + 1,
        question: data.question,
        options: data.options,
        ownerUserId: data.ownerUserId,
        theme: data.theme,
      },
    });
    await tx.trifectaTable.update({
      where: { id: tableId },
      data: { phase: "ANSWERING" },
    });
    return { roundId: round.id };
  });
}

/**
 * 自分の回答(上位3つ)を保存する。締め切りまで、何度でも上書きできる。
 */
export async function submitPicks(
  userId: string,
  tableId: string,
  rawPicks: readonly number[],
) {
  const picks = picksSchema.parse(rawPicks);

  await prisma.$transaction(async (tx) => {
    await requireMember(tx, tableId, userId);
    // 回の行を共有ロックする。締め切り(排他ロック)は、この保存が終わるまで待つので、
    // 「締め切りのあとに、回答が入る」ことも、「採点から漏れる回答」も起きない
    const round = await lockCurrentRound(tx, tableId, "share");
    if (!round || round.status !== "OPEN") {
      throw new TrifectaError("INVALID_STATE", "いまは、回答できません");
    }
    await tx.trifectaPick.upsert({
      where: { roundId_userId: { roundId: round.id, userId } },
      create: { roundId: round.id, userId, picks },
      update: { picks },
    });
  });
}

/**
 * 締め切る(管理者だけ)。オーナーが回答済みでないと、締め切れない。
 * 回を締め切り済みにして、全員を採点し、テーブルを「回答公開」にする。
 */
export async function closeRound(userId: string, tableId: string) {
  await prisma.$transaction(async (tx) => {
    // 排他ロック: 実行中の回答の保存が終わるのを待ち、これ以降の保存は、状態を見て拒否される。
    // 同時に2回押されても、2回目は、状態が OPEN でないので拒否される(二重に採点しない)
    const round = await lockCurrentRound(tx, tableId, "update");
    await requireAdmin(tx, tableId, userId);
    if (!round || round.status !== "OPEN") {
      throw new TrifectaError("INVALID_STATE", "いまは、締め切れません");
    }

    const picks = await tx.trifectaPick.findMany({
      where: { roundId: round.id },
    });
    const ownerPick = picks.find((p) => p.userId === round.ownerUserId);
    if (!ownerPick) {
      throw new TrifectaError(
        "OWNER_NOT_ANSWERED",
        "オーナーが回答するまで、締め切れません",
      );
    }

    await tx.trifectaRound.update({
      where: { id: round.id },
      data: { status: "CLOSED", closedAt: new Date() },
    });
    // オーナー本人は、採点しない(hit_type と points は、null のまま)
    for (const pick of picks) {
      if (pick.userId === round.ownerUserId) continue;
      // 採点には、並べた7つのうち、上位3つだけを使う
      const result = scorePicks(
        topPicks(ownerPick.picks),
        topPicks(pick.picks),
      );
      await tx.trifectaPick.update({
        where: { roundId_userId: { roundId: round.id, userId: pick.userId } },
        data: { hitType: result.type, points: result.points },
      });
    }
    await tx.trifectaTable.update({
      where: { id: tableId },
      data: { phase: "PRESENTING" },
    });
  });
}

/**
 * 回答公開で、参加者1人の枠を開ける(管理者だけ)。全員の画面で開くように、DBに記録する。
 */
export async function openPicks(
  userId: string,
  tableId: string,
  targetUserId: string,
) {
  await prisma.$transaction(async (tx) => {
    // テーブルの行をロックする。続けて2人を開けても、片方の記録が消えないようにするため
    await lockTable(tx, tableId);
    const table = await requireAdmin(tx, tableId, userId);
    const round = await tx.trifectaRound.findFirst({
      where: { tableId },
      orderBy: { seq: "desc" },
    });
    if (table.phase !== "PRESENTING" || !round) {
      throw new TrifectaError("INVALID_STATE", "いまは、回答を開けられません");
    }
    const pick = await tx.trifectaPick.findUnique({
      where: { roundId_userId: { roundId: round.id, userId: targetUserId } },
    });
    // オーナーの選択は正解なので、ここでは開けさせない
    if (!pick || targetUserId === round.ownerUserId) {
      throw new TrifectaError("NOT_FOUND", "その人の回答はありません");
    }
    if (round.openedUserIds.includes(targetUserId)) return;
    await tx.trifectaRound.update({
      where: { id: round.id },
      data: { openedUserIds: { push: targetUserId } },
    });
  });
}

/**
 * 回答公開を終えて、正解発表へ進む(管理者だけ)。
 */
export async function announceResult(userId: string, tableId: string) {
  await prisma.$transaction(async (tx) => {
    await lockTable(tx, tableId);
    const table = await requireAdmin(tx, tableId, userId);
    if (table.phase !== "PRESENTING") {
      throw new TrifectaError("INVALID_STATE", "いまは、正解発表できません");
    }
    await tx.trifectaTable.update({
      where: { id: tableId },
      data: { phase: "REVEALED" },
    });
  });
}

/**
 * このゲームを中止する(管理者だけ)。オーナーが未回答のときだけできる。採点せず、出題待ちに戻る。
 */
export async function cancelRound(userId: string, tableId: string) {
  await prisma.$transaction(async (tx) => {
    const round = await lockCurrentRound(tx, tableId, "update");
    await requireAdmin(tx, tableId, userId);
    if (!round || round.status !== "OPEN") {
      throw new TrifectaError("INVALID_STATE", "いまは、中止できません");
    }
    const ownerPick = await tx.trifectaPick.findUnique({
      where: {
        roundId_userId: { roundId: round.id, userId: round.ownerUserId },
      },
    });
    if (ownerPick) {
      throw new TrifectaError(
        "OWNER_ANSWERED",
        "オーナーが回答済みなので、中止できません。締め切ってください",
      );
    }
    await tx.trifectaRound.update({
      where: { id: round.id },
      data: { status: "CANCELED" },
    });
    await tx.trifectaTable.update({
      where: { id: tableId },
      data: { phase: "WAITING" },
    });
  });
}

/**
 * 次のゲームへ進む(管理者だけ)。発表済みのテーブルを、出題待ちに戻す。
 */
export async function nextGame(userId: string, tableId: string) {
  await prisma.$transaction(async (tx) => {
    await lockTable(tx, tableId);
    const table = await requireAdmin(tx, tableId, userId);
    if (table.phase !== "REVEALED") {
      throw new TrifectaError(
        "INVALID_STATE",
        "いまは、次のゲームへ進めません",
      );
    }
    await tx.trifectaTable.update({
      where: { id: tableId },
      data: { phase: "WAITING" },
    });
  });
}

/**
 * 管理者を変更する。**現在の管理者でなくても、メンバーなら誰でも**できる(管理者がオフラインでも進められるように)。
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
    const target = await tx.trifectaMember.findUnique({
      where: { tableId_userId: { tableId, userId: newAdminUserId } },
    });
    if (!target) {
      throw new TrifectaError(
        "NOT_MEMBER",
        "管理者は、メンバーから選んでください",
      );
    }
    await tx.trifectaTable.update({
      where: { id: tableId },
      data: { adminUserId: newAdminUserId },
    });
  });
}
