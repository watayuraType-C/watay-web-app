/**
 * 挑戦2の状態の読み書き(テーブル `otoshidama2027_bear_rounds` と `otoshidama2027_bear_takes`)。
 * 誰が呼べるかは、呼ぶ側で確認すること。
 */
import { prisma } from "@/lib/prisma";
import {
  type BearState,
  COUNTDOWN_MS,
  isRoundOver,
  makeSchedule,
  takeAmount,
} from "./bear";
import type { Seat } from "./timer";

/** 一番新しい回を返す。 */
function latestRound() {
  return prisma.otoshidama2027BearRound.findFirst({
    orderBy: { id: "desc" },
    include: { takes: true },
  });
}

/** 今の回と、取り返した合計を返す。 */
export async function getBearState(): Promise<BearState> {
  const [round, sum] = await Promise.all([
    latestRound(),
    prisma.otoshidama2027BearTake.aggregate({ _sum: { amount: true } }),
  ]);
  return {
    serverNow: Date.now(),
    round: round && {
      id: round.id,
      startAt: round.startAt.getTime(),
      wakeMs: round.wakeMs,
      peeksMs: round.peeksMs,
    },
    takes: round?.takes.map(({ seat, amount }) => ({ seat, amount })) ?? [],
    total: sum._sum.amount ?? 0,
  };
}

/** 新しい回を始める。今の回が終わっていなければ、何もしない(連打対策)。 */
export async function startBearRound(): Promise<void> {
  const { round, serverNow } = await getBearState();
  if (!isRoundOver(round, serverNow)) return;
  await prisma.otoshidama2027BearRound.create({
    data: {
      startAt: new Date(serverNow + COUNTDOWN_MS),
      ...makeSchedule(Math.random),
    },
  });
}

/** 押し始めたことを記録する(主催者の画面に「粘っている」と出すため)。1回の回につき1人1回。 */
export async function beginHold(seat: Seat, roundId: number): Promise<void> {
  const round = await latestRound();
  if (round?.id !== roundId) return;
  await prisma.otoshidama2027BearTake.createMany({
    data: [{ seat, roundId }],
    skipDuplicates: true,
  });
}

/** 指を離した結果を記録する。時刻は、回の開始からのミリ秒。最初の1回だけを残す。 */
export async function endHold(
  seat: Seat,
  roundId: number,
  pressMs: number,
  releaseMs: number,
): Promise<void> {
  const round = await latestRound();
  if (round?.id !== roundId) return;
  await prisma.otoshidama2027BearTake.updateMany({
    where: { seat, roundId, amount: null },
    data: { amount: takeAmount(pressMs, releaseMs, round.wakeMs) },
  });
}

/** すべての回を消して、0円に戻す。 */
export async function resetBear(): Promise<void> {
  await prisma.otoshidama2027BearRound.deleteMany();
}
