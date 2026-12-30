/**
 * お年玉企画2027 のクリア記録の読み書き(テーブル `otoshidama2027_clears`)。
 */
import { prisma } from "@/lib/prisma";
import { challengeStatus, findChallenge } from "./challenges";

/** クリア済みの挑戦の番号を返す。 */
export async function getClearedSet(): Promise<Set<number>> {
  const rows = await prisma.otoshidama2027Clear.findMany({
    select: { challengeNo: true },
  });
  return new Set(rows.map((row) => row.challengeNo));
}

/**
 * 挑戦をクリアとして記録する。存在しない番号や、まだ開いていない挑戦は、記録せずに false を返す。
 * 画面を通さずに呼ばれても、順番を飛ばせないようにするため、ここで確認する。
 */
export async function recordClear(no: number): Promise<boolean> {
  if (!findChallenge(no)) return false;
  if (challengeStatus(no, await getClearedSet()) === "locked") return false;
  // 2台から同時に押しても失敗せず、最初にクリアした日時が残るように、すでにある行は飛ばす
  await prisma.otoshidama2027Clear.createMany({
    data: [{ challengeNo: no }],
    skipDuplicates: true,
  });
  return true;
}

/** クリアの記録をすべて消して、最初からにする。呼ぶ前に、主催者かを確認すること。 */
export async function resetClears(): Promise<void> {
  await prisma.otoshidama2027Clear.deleteMany();
}
