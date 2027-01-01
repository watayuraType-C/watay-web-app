/**
 * 1人用の「もう一度遊ぶ」の Server Action。クイズの答え合わせと、ヒントだけを行う。
 * 本番の進捗に影響しないように、ここでは DB に何も書き込まない。
 */
"use server";

import { z } from "zod";
import {
  CHALLENGE1_HINTS,
  CHALLENGE1_NO,
  isCorrectAnswer1,
} from "@/features/otoshidama2027/challenge1";
import {
  allHints,
  CHALLENGE3_NO,
  isCorrectAnswer,
} from "@/features/otoshidama2027/challenge3";
import { QUIZ_NUMBERS } from "@/features/otoshidama2027/quiz";
import {
  isCorrectQuizAnswer,
  quizTitle,
} from "@/features/otoshidama2027/quiz-answers";
import { requireReplay } from "@/features/otoshidama2027/require-replay";

/** 画面から送られた回答の検査。長すぎる入力は扱わない。 */
const answerSchema = z.string().max(50);

/** 合言葉を答える挑戦(1と3)の番号の検査。 */
const puzzleSchema = z.literal([CHALLENGE1_NO, CHALLENGE3_NO]);

/** 答え合わせの結果。`title` は、正解したときに見せる言葉。 */
export type ReplayResult = { wrong: boolean; title: string | null };

/** 挑戦1か3の答え合わせをする。 */
export async function checkPuzzle(
  challengeNo: number,
  _previous: ReplayResult,
  formData: FormData,
): Promise<ReplayResult> {
  await requireReplay();
  const no = puzzleSchema.parse(challengeNo);
  const answer = answerSchema.safeParse(formData.get("answer"));
  const isCorrect = no === CHALLENGE1_NO ? isCorrectAnswer1 : isCorrectAnswer;
  return answer.success && isCorrect(answer.data)
    ? { wrong: false, title: answer.data }
    : { wrong: true, title: null };
}

/** 挑戦1か3の、すべてのヒントを返す。1人用では、暗証番号の紙を探さなくてよい。 */
export async function getPuzzleHints(challengeNo: number): Promise<string[]> {
  await requireReplay();
  return puzzleSchema.parse(challengeNo) === CHALLENGE1_NO
    ? [...CHALLENGE1_HINTS]
    : allHints().map(({ rank, text }) => `${rank}位: ${text}`);
}

/** アニメの絵の、1問の答え合わせをする。 */
export async function checkQuiz(
  questionNo: number,
  _previous: ReplayResult,
  formData: FormData,
): Promise<ReplayResult> {
  await requireReplay();
  const no = z.literal(QUIZ_NUMBERS).parse(questionNo);
  const answer = answerSchema.safeParse(formData.get("answer"));
  return answer.success && isCorrectQuizAnswer(no, answer.data)
    ? { wrong: false, title: quizTitle(no) }
    : { wrong: true, title: null };
}
