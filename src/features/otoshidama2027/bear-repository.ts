/**
 * 挑戦2の状態の読み書き(テーブル `otoshidama2027_bear_rounds` と `otoshidama2027_bear_takes`)。
 * 誰が呼べるかは、呼ぶ側で確認すること。
 */
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import {
  BEAR_LEVELS,
  type BearLevel,
  type BearState,
  COUNTDOWN_MS,
  DEFAULT_BEAR_LEVEL,
  GOAL_YEN,
  isRoundOver,
  makeSchedule,
  takeAmount,
} from "./bear";
import type { Seat } from "./timer";

/** DBの操作に使うもの。まとめて1つの処理にするとき(トランザクション)は、その中のものを渡す。 */
type Db = Prisma.TransactionClient;

/** 挑戦2の書き込みを1つずつ順番に行うための、鍵の番号。ほかの処理と重ならない値なら何でもよい。 */
const LOCK_KEY = 20270102;

/**
 * 合計を読んでから書き込む処理を、1つずつ順番に行う。
 * 「1万円に届いた」と「捕まって0円になった」が同時に届いても、どちらか先の方だけが有効になる。
 */
function inOrder(action: (db: Db) => Promise<void>): Promise<void> {
  return prisma.$transaction(async (db) => {
    await db.$executeRaw`SELECT pg_advisory_xact_lock(${LOCK_KEY}::bigint)`;
    await action(db);
  });
}

/** 一番新しい回を返す。 */
function latestRound(db: Db) {
  return db.otoshidama2027BearRound.findFirst({
    orderBy: { id: "desc" },
    include: { takes: { orderBy: { seat: "asc" } } },
  });
}

/** DBの文字を難易度にする。定義にない値なら、最初の難易度として扱う。 */
function toLevel(value: string): BearLevel {
  return Object.hasOwn(BEAR_LEVELS, value)
    ? (value as BearLevel)
    : DEFAULT_BEAR_LEVEL;
}

/** 取り返した合計を返す。誰かが捕まった回までの分は、全額奪われたので数えない。 */
async function currentTotal(db: Db): Promise<number> {
  const lost = await db.otoshidama2027BearTake.aggregate({
    where: { caught: true },
    _max: { roundId: true },
  });
  const sum = await db.otoshidama2027BearTake.aggregate({
    where: { roundId: { gt: lost._max.roundId ?? 0 } },
    _sum: { amount: true },
  });
  return sum._sum.amount ?? 0;
}

/** 今の回と、取り返した合計を返す。 */
export async function getBearState(): Promise<BearState> {
  const [round, total] = await Promise.all([
    latestRound(prisma),
    currentTotal(prisma),
  ]);
  return {
    serverNow: Date.now(),
    round: round && {
      id: round.id,
      startAt: round.startAt.getTime(),
      wakeMs: round.wakeMs,
      peeksMs: round.peeksMs,
      level: toLevel(round.level),
    },
    takes:
      round?.takes.map(({ seat, amount, caught }) => ({
        seat,
        amount,
        caught,
      })) ?? [],
    total,
  };
}

/**
 * `level` の難易度で、次の回を始める。今の回が終わっていないときや、目標に届いた後は、何もしない。
 * 主催者の画面が自動で何度も呼ぶので、重なって呼ばれても、回は1つしか増えない。
 */
export function startBearRound(level: BearLevel): Promise<void> {
  return inOrder(async (db) => {
    const round = await latestRound(db);
    const now = Date.now();
    if (
      round &&
      !isRoundOver({ ...round, startAt: round.startAt.getTime() }, now)
    ) {
      return;
    }
    if ((await currentTotal(db)) >= GOAL_YEN) return;
    await db.otoshidama2027BearRound.create({
      data: {
        startAt: new Date(now + COUNTDOWN_MS),
        level,
        ...makeSchedule(Math.random),
      },
    });
  });
}

/** 押し始めたことを記録する(主催者の画面に「粘っている」と出すため)。1回の回につき1人1回。 */
export async function beginHold(seat: Seat, roundId: number): Promise<void> {
  const round = await latestRound(prisma);
  if (round?.id !== roundId) return;
  await prisma.otoshidama2027BearTake.createMany({
    data: [{ seat, roundId }],
    skipDuplicates: true,
  });
}

/**
 * 指を離した結果を記録する。時刻は、回の開始からのミリ秒。最初の1回だけを残す。
 * 起きた瞬間に押していたら「捕まった」と記録し、それまでの合計を、チーム全員分なくす。
 */
export function endHold(
  seat: Seat,
  roundId: number,
  pressMs: number,
  releaseMs: number,
): Promise<void> {
  return inOrder(async (db) => {
    const round = await latestRound(db);
    if (round?.id !== roundId) return;
    // 誰かが先に目標へ届いていたら、もう成功なので、後から捕まっても奪われない
    if ((await currentTotal(db)) >= GOAL_YEN) return;
    await db.otoshidama2027BearTake.updateMany({
      where: { seat, roundId, amount: null },
      data: {
        amount: takeAmount(pressMs, releaseMs, {
          wakeMs: round.wakeMs,
          level: toLevel(round.level),
        }),
        caught: releaseMs >= round.wakeMs,
      },
    });
  });
}

/**
 * 合計を、目標の金額にする(主催者のクリア扱い)。足りない分を持ち帰った、終わった回を1つ足す。
 * 合計が目標に届くので、画面では、いつもの結末(クマが逃げる場面)が始まる。
 */
export function fillBearGoal(): Promise<void> {
  return inOrder(async (db) => {
    const total = await currentTotal(db);
    if (total >= GOAL_YEN) return;
    await db.otoshidama2027BearRound.create({
      data: {
        startAt: new Date(Date.now() - 60_000),
        ...makeSchedule(Math.random),
        takes: { create: { seat: "host", amount: GOAL_YEN - total } },
      },
    });
  });
}

/** すべての回を消して、0円に戻す。 */
export async function resetBear(): Promise<void> {
  await prisma.otoshidama2027BearRound.deleteMany();
}
