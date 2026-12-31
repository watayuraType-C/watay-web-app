/**
 * 挑戦4の状態の読み書き(テーブル `otoshidama2027_timer_seats` と `otoshidama2027_timer_settings`)。
 * 誰が呼べるかは、呼ぶ側で確認すること。
 */
import { randomInt, randomUUID } from "node:crypto";
import { prisma } from "@/lib/prisma";
import {
  DEFAULT_DIFFICULTY,
  DIFFICULTIES,
  type Difficulty,
  type Seat,
  SEATS,
  type SeatState,
  TARGET_SEC,
} from "./timer";

/** 次の回から使う難易度を返す。 */
export async function getDifficulty(): Promise<Difficulty> {
  const row = await prisma.otoshidama2027TimerSetting.findUnique({
    where: { id: 1 },
  });
  return row && Object.hasOwn(DIFFICULTIES, row.difficulty)
    ? (row.difficulty as Difficulty)
    : DEFAULT_DIFFICULTY;
}

/** 次の回から使う難易度を変える。 */
export async function setDifficulty(difficulty: Difficulty): Promise<void> {
  await prisma.otoshidama2027TimerSetting.upsert({
    where: { id: 1 },
    create: { id: 1, difficulty },
    update: { difficulty },
  });
}

/** 新しい回の、3席分の行を作る。狙いの秒数は、席ごとにランダム。 */
async function newSeatRows() {
  const roundId = randomUUID();
  const { toleranceMs } = DIFFICULTIES[await getDifficulty()];
  return SEATS.map((seat) => ({
    seat,
    roundId,
    toleranceMs,
    targetSec: randomInt(TARGET_SEC.min, TARGET_SEC.max + 1),
  }));
}

/** 今の回の状態を、席の順に返す。まだ回がなければ作る。 */
export async function getRound(): Promise<SeatState[]> {
  const find = () =>
    prisma.otoshidama2027TimerSeat.findMany({ orderBy: { seat: "asc" } });
  const seats = await find();
  if (seats.length === SEATS.length) return seats;
  // 何台かが同時に開いても失敗しないように、すでにある行は飛ばす
  await prisma.otoshidama2027TimerSeat.createMany({
    data: await newSeatRows(),
    skipDuplicates: true,
  });
  return find();
}

/** 再挑戦。3人全員を、新しい秒数の回にする。 */
export async function startNewRound(): Promise<void> {
  const data = await newSeatRows();
  await prisma.$transaction([
    prisma.otoshidama2027TimerSeat.deleteMany(),
    prisma.otoshidama2027TimerSeat.createMany({ data }),
  ]);
}

/** 回を消す(進捗リセット用)。難易度の設定は残す。 */
export async function deleteRound(): Promise<void> {
  await prisma.otoshidama2027TimerSeat.deleteMany();
}

/** スタートを記録する。挑戦は1回だけなので、記録できなければ false。 */
export async function startSeat(
  seat: Seat,
  roundId: string,
): Promise<boolean> {
  const { count } = await prisma.otoshidama2027TimerSeat.updateMany({
    where: { seat, roundId, startedAt: null },
    data: { startedAt: new Date() },
  });
  return count === 1;
}

/** 止めた時間を記録する。最初の1回だけを残し、前の回の記録は無視する。 */
export async function stopSeat(
  seat: Seat,
  roundId: string,
  stoppedMs: number,
): Promise<void> {
  await prisma.otoshidama2027TimerSeat.updateMany({
    where: { seat, roundId, startedAt: { not: null }, stoppedMs: null },
    data: { stoppedMs },
  });
}

/** 席を、成功にする(主催者が、詰まったときに使う)。 */
export async function forceSeat(seat: Seat): Promise<void> {
  await prisma.otoshidama2027TimerSeat.updateMany({
    where: { seat },
    data: { forced: true },
  });
}
