/**
 * 挑戦4(ジャストタイムストップ)のルール。DBに触れない処理だけを置いて、画面とテストの両方から使う。
 */

/** 挑戦4の番号。 */
export const CHALLENGE4_NO = 4;

/** 挑戦する席。役割の名前と同じ。 */
export const SEATS = ["user1", "user2", "user3"] as const;

/** 席の名前。 */
export type Seat = (typeof SEATS)[number];

/** 難易度と、許す誤差(ミリ秒)。 */
export const DIFFICULTIES = {
  high: { label: "高", toleranceMs: 50 },
  middle: { label: "中", toleranceMs: 300 },
  low: { label: "低", toleranceMs: 1000 },
} as const;

/** 難易度のキー。 */
export type Difficulty = keyof typeof DIFFICULTIES;

/** 難易度を選んでいないときの難易度。 */
export const DEFAULT_DIFFICULTY: Difficulty = "high";

/** 狙いの秒数の範囲(両端を含む)。 */
export const TARGET_SEC = { min: 7, max: 20 } as const;

/** スタートから、この時間を過ぎると、時計の数字を隠す(ミリ秒)。 */
export const VISIBLE_MS = 3000;

/** 1つの席の、今の回の状態。 */
export type SeatState = {
  seat: string;
  roundId: string;
  targetSec: number;
  toleranceMs: number;
  startedAt: Date | null;
  stoppedMs: number | null;
  forced: boolean;
};

/** 画面に表示する、席の状況。 */
export type SeatStatus = "waiting" | "running" | "success" | "failed";

/** 文字列が、席の名前かを返す。主催者などは、席ではない。 */
export function isSeat(value: string): value is Seat {
  return (SEATS as readonly string[]).includes(value);
}

/** 表示している桁(100分の1秒)と判定がずれないように、ミリ秒を丸める。 */
export function roundToCentiseconds(ms: number): number {
  return Math.round(ms / 10) * 10;
}

/** 席の状況を決める。主催者が成功にした場合は、記録に関係なく成功。 */
export function seatStatus(
  state: Pick<
    SeatState,
    "targetSec" | "toleranceMs" | "startedAt" | "stoppedMs" | "forced"
  >,
): SeatStatus {
  if (state.forced) return "success";
  if (state.stoppedMs === null) {
    return state.startedAt ? "running" : "waiting";
  }
  const error = Math.abs(state.stoppedMs - state.targetSec * 1000);
  return error <= state.toleranceMs ? "success" : "failed";
}

/** 同じ回で、3人全員が成功したかを返す。 */
export function isRoundCleared(seats: readonly SeatState[]): boolean {
  return (
    seats.length === SEATS.length &&
    seats.every((state) => seatStatus(state) === "success")
  );
}

/** ミリ秒を、「12.34」の形の秒にする。 */
export function formatSeconds(ms: number): string {
  return (ms / 1000).toFixed(2);
}
