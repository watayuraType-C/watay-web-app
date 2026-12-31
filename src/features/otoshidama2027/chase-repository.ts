/**
 * 挑戦5の状態の読み書き(テーブル `otoshidama2027_chases` と `otoshidama2027_chase_seats`)。
 * 誰が呼べるかは、呼ぶ側で確認すること。
 */
import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/prisma";
import {
  CHASE_COUNTDOWN_MS,
  type ChaseState,
  distanceOf,
  isNetInSync,
  ROLES,
} from "./chase";
import { type Seat, SEATS } from "./timer";

/** 今の状態を返す。 */
export async function getChaseState(): Promise<ChaseState> {
  const [run, seats] = await Promise.all([
    prisma.otoshidama2027Chase.findUnique({ where: { id: 1 } }),
    prisma.otoshidama2027ChaseSeat.findMany({ orderBy: { seat: "asc" } }),
  ]);
  return {
    serverNow: Date.now(),
    run: run && {
      runId: run.runId,
      startAt: run.startAt.getTime(),
      captured: run.capturedAt !== null,
    },
    seats: seats.map(({ seat, score, netAt }) => ({
      seat,
      score,
      netAt: netAt?.getTime() ?? null,
    })),
  };
}

/** 追跡を、最初から始める。 */
export async function startChase(): Promise<void> {
  const data = {
    runId: randomUUID(),
    startAt: new Date(Date.now() + CHASE_COUNTDOWN_MS),
    capturedAt: null,
  };
  await prisma.$transaction([
    prisma.otoshidama2027ChaseSeat.deleteMany(),
    prisma.otoshidama2027ChaseSeat.createMany({
      data: SEATS.map((seat) => ({ seat })),
    }),
    prisma.otoshidama2027Chase.upsert({
      where: { id: 1 },
      create: { id: 1, ...data },
      update: data,
    }),
  ]);
}

/** 回を消して、始める前に戻す。 */
export async function resetChase(): Promise<void> {
  await prisma.$transaction([
    prisma.otoshidama2027ChaseSeat.deleteMany(),
    prisma.otoshidama2027Chase.deleteMany(),
  ]);
}

/** 今の回かを確かめる。 */
async function isCurrentRun(runId: string): Promise<boolean> {
  const run = await prisma.otoshidama2027Chase.findUnique({
    where: { id: 1 },
  });
  return run?.runId === runId;
}

/** 成功の数を記録する。同じ内容を何度送っても変わらないように、足すのではなく置き換える。 */
export async function setScore(
  seat: Seat,
  runId: string,
  score: number,
): Promise<void> {
  if (!(await isCurrentRun(runId))) return;
  await prisma.otoshidama2027ChaseSeat.updateMany({
    where: { seat },
    data: { score: Math.min(Math.max(score, 0), ROLES[seat].goal) },
  });
}

/** 捕まえたことを記録する。 */
export async function captureBear(): Promise<void> {
  await prisma.otoshidama2027Chase.updateMany({
    where: { capturedAt: null },
    data: { capturedAt: new Date() },
  });
}

/**
 * 網を投げる。追いついていて、3人の時刻がそろえば捕まえて true を返す。
 * 時刻は、通信の速さの違いが出ないように、各端末で測った値(サーバーの時計に合わせたもの)を使う。
 */
export async function throwNet(
  seat: Seat,
  runId: string,
  pressedAt: number,
): Promise<boolean> {
  if (!(await isCurrentRun(runId))) return false;
  if (distanceOf(await getChaseState()) > 0) return false;
  await prisma.otoshidama2027ChaseSeat.updateMany({
    where: { seat },
    data: { netAt: new Date(pressedAt) },
  });
  const { seats } = await getChaseState();
  if (!isNetInSync(seats.map((item) => item.netAt))) return false;
  await captureBear();
  return true;
}
