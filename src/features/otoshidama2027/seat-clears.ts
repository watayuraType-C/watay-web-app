/**
 * 1人ずつ答える挑戦(挑戦1と3)のルール。3人とも正解すると、チームのクリアになる。
 */
import { CHALLENGE1_NO } from "./challenge1";
import { CHALLENGE3_NO } from "./challenge3";
import { SEATS } from "./timer";

/** 1人ずつ答える挑戦の番号。 */
export const PER_SEAT_CHALLENGES = [CHALLENGE1_NO, CHALLENGE3_NO] as const;

/** 1人ずつ答える挑戦かを返す。 */
export function isPerSeat(no: number): boolean {
  return PER_SEAT_CHALLENGES.some((item) => item === no);
}

/** 3人とも正解したかを返す。`solved` は、正解した人の席。 */
export function isEveryoneCleared(solved: readonly string[]): boolean {
  return SEATS.every((seat) => solved.includes(seat));
}
