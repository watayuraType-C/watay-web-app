/**
 * 挑戦5の状態の読み書き(テーブル `otoshidama2027_chase_runs` と `otoshidama2027_chase_runners`)。
 * 誰が呼べるかは、呼ぶ側で確認すること。
 */
import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/prisma";
import {
  CHASE_COUNTDOWN_MS,
  type ChaseState,
  DEFAULT_LEVEL,
  type Level,
  LEVELS,
} from "./chase";
import { type Seat, SEATS } from "./timer";

/** 今の状態を返す。 */
export async function getChaseState(): Promise<ChaseState> {
  const [run, runners] = await Promise.all([
    prisma.otoshidama2027ChaseRun.findUnique({ where: { id: 1 } }),
    prisma.otoshidama2027ChaseRunner.findMany({ orderBy: { seat: "asc" } }),
  ]);
  return {
    serverNow: Date.now(),
    run: run && {
      runId: run.runId,
      level: Object.hasOwn(LEVELS, run.level)
        ? (run.level as Level)
        : DEFAULT_LEVEL,
      startAt: run.startAt.getTime(),
    },
    runners: runners.map(({ seat, endedMs, finished, forced }) => ({
      seat: seat as Seat,
      endedMs,
      finished,
      forced,
    })),
  };
}

/** 新しい回を始める(全員やり直し)。 */
export async function startChase(level: Level): Promise<void> {
  const data = {
    runId: randomUUID(),
    level,
    startAt: new Date(Date.now() + CHASE_COUNTDOWN_MS),
  };
  await prisma.$transaction([
    prisma.otoshidama2027ChaseRunner.deleteMany(),
    prisma.otoshidama2027ChaseRunner.createMany({
      data: SEATS.map((seat) => ({ seat })),
    }),
    prisma.otoshidama2027ChaseRun.upsert({
      where: { id: 1 },
      create: { id: 1, ...data },
      update: data,
    }),
  ]);
}

/** 回を消して、始める前に戻す。 */
export async function resetChase(): Promise<void> {
  await prisma.$transaction([
    prisma.otoshidama2027ChaseRunner.deleteMany(),
    prisma.otoshidama2027ChaseRun.deleteMany(),
  ]);
}

/**
 * アウトかゴールを記録する。最初の1回だけを残し、前の回の記録は無視する。
 */
export async function endRunner(
  seat: Seat,
  runId: string,
  endedMs: number,
  finished: boolean,
): Promise<void> {
  const run = await prisma.otoshidama2027ChaseRun.findUnique({
    where: { id: 1 },
  });
  if (run?.runId !== runId) return;
  await prisma.otoshidama2027ChaseRunner.updateMany({
    where: { seat, endedMs: null },
    data: { endedMs, finished },
  });
}

/** 席をクリア扱いにする(主催者が、詰まったときに使う)。 */
export async function forceRunner(seat: Seat): Promise<void> {
  await prisma.otoshidama2027ChaseRunner.updateMany({
    where: { seat },
    data: { forced: true },
  });
}
