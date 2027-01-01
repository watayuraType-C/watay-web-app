/**
 * 挑戦5(超抽象アニメ美術館)のルール。画面とサーバーの両方から使う。
 * 答えはブラウザに送られないように、ここではなく quiz-answers.ts に書く。
 */
import { type Seat, SEATS } from "./timer";

/** 挑戦5の番号。 */
export const CHALLENGE5_NO = 5;

/** 問題の番号。絵は `public/otoshidama2027/quiz-<番号>.webp`。 */
export const QUIZ_NUMBERS = [1, 2, 3, 4, 5, 6] as const;

/** 1人が正解した、1つの問題。 */
export type QuizSolved = { seat: string; questionNo: number };

/** 席ごとの正解数を返す。テレビには、どの問題かは出さず、数だけを見せる。 */
export function quizCounts(
  solved: readonly QuizSolved[],
): { seat: Seat; count: number }[] {
  return SEATS.map((seat) => ({
    seat,
    count: solved.filter((item) => item.seat === seat).length,
  }));
}

/** 誰か1人が、全部の問題に正解したかを返す。3人の正解は、足し合わせない。 */
export function isQuizCleared(solved: readonly QuizSolved[]): boolean {
  return quizCounts(solved).some(({ count }) => count === QUIZ_NUMBERS.length);
}
