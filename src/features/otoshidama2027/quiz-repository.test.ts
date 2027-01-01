/**
 * 挑戦5の正解の読み書き(quiz-repository.ts)のテスト。実際の PostgreSQL を使う。
 * テーブル全体を消すため、手元のDBの挑戦5の正解は、テストのたびにリセットされる。
 */
import { afterAll, beforeEach, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import { getQuizSolved, recordQuizSolved, resetQuiz } from "./quiz-repository";

beforeEach(resetQuiz);
afterAll(async () => {
  await resetQuiz();
  await prisma.$disconnect();
});

it("同じ問題の正解は1つとして残り、ほかの人の記録とは分かれる", async () => {
  await Promise.all([
    recordQuizSolved("user1", 2),
    recordQuizSolved("user1", 2),
  ]);
  await recordQuizSolved("user2", 1);
  expect(await getQuizSolved()).toEqual([
    { seat: "user2", questionNo: 1 },
    { seat: "user1", questionNo: 2 },
  ]);
});
