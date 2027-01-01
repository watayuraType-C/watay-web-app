/**
 * 挑戦5の正解の読み書き(テーブル `otoshidama2027_quiz_solved`)。
 * 誰が呼べるかは、呼ぶ側で確認すること。
 */
import { prisma } from "@/lib/prisma";
import type { QuizSolved } from "./quiz";
import type { Seat } from "./timer";

/** 全員の正解を、問題の順に返す。 */
export async function getQuizSolved(): Promise<QuizSolved[]> {
  return prisma.otoshidama2027QuizSolved.findMany({
    select: { seat: true, questionNo: true },
    orderBy: { questionNo: "asc" },
  });
}

/** 正解を記録する。同じ問題に何度正解しても、1つとして数える。 */
export async function recordQuizSolved(
  seat: Seat,
  questionNo: number,
): Promise<void> {
  await prisma.otoshidama2027QuizSolved.createMany({
    data: [{ seat, questionNo }],
    skipDuplicates: true,
  });
}

/** 全員の正解を消す(進捗リセット用)。 */
export async function resetQuiz(): Promise<void> {
  await prisma.otoshidama2027QuizSolved.deleteMany();
}
