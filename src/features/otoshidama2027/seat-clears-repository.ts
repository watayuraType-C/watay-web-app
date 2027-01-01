/**
 * 挑戦1と3で、正解した人の読み書き(テーブル `otoshidama2027_seat_clears`)。
 * 誰が呼べるかは、呼ぶ側で確認すること。
 */
import { prisma } from "@/lib/prisma";
import { recordClear } from "./repository";
import { isEveryoneCleared } from "./seat-clears";
import type { Seat } from "./timer";

/** その挑戦に正解した人の席を返す。 */
export async function getSeatClears(challengeNo: number): Promise<string[]> {
  const rows = await prisma.otoshidama2027SeatClear.findMany({
    where: { challengeNo },
    select: { seat: true },
    orderBy: { seat: "asc" },
  });
  return rows.map(({ seat }) => seat);
}

/** 正解した人を記録する。3人そろったら、挑戦をクリアにする。 */
export async function recordSeatClears(
  challengeNo: number,
  seats: readonly Seat[],
): Promise<void> {
  await prisma.otoshidama2027SeatClear.createMany({
    data: seats.map((seat) => ({ challengeNo, seat })),
    skipDuplicates: true,
  });
  if (isEveryoneCleared(await getSeatClears(challengeNo))) {
    await recordClear(challengeNo);
  }
}

/** 全員の正解を消す(進捗リセット用)。 */
export async function resetSeatClears(): Promise<void> {
  await prisma.otoshidama2027SeatClear.deleteMany();
}
