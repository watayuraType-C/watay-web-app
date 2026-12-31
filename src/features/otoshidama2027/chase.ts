/**
 * 挑戦5(悪いクマを追え)のルール。DBに触れない処理だけを置いて、画面とサーバーとテストから使う。
 */
import { SEATS, type Seat } from "./timer";

/** 挑戦5の番号。 */
export const CHALLENGE5_NO = 5;

/** スタートを押してから、追跡が始まるまでの時間(ミリ秒)。 */
export const CHASE_COUNTDOWN_MS = 4000;

/** 追跡を始めるときの、クマまでの距離(m)。 */
export const START_DISTANCE = 100;

/** 3人の「網を投げる」が、この時間の中にそろえば捕まえる(ミリ秒)。 */
export const NET_WINDOW_MS = 1200;

/** 席ごとの役目と、役目を果たすのに必要な成功の数。 */
export const ROLES: Record<
  Seat,
  { name: string; guide: string; goal: number }
> = {
  user1: { name: "エンジン", guide: "連打して加速しろ!", goal: 200 },
  user2: {
    name: "ハンドル",
    guide: "左右に動いて、障害物をよけろ!",
    goal: 15,
  },
  user3: {
    name: "見張り",
    guide: "クマが投げてくる物を、タップで撃ち落とせ!",
    goal: 15,
  },
};

/** 画面に返す、挑戦5の状態。 */
export type ChaseState = {
  serverNow: number;
  run: { runId: string; startAt: number; captured: boolean } | null;
  seats: { seat: string; score: number; netAt: number | null }[];
};

/** その席の、役目の進み具合(0〜1)。 */
export function progressOf(state: ChaseState, seat: Seat): number {
  const score = state.seats.find((item) => item.seat === seat)?.score ?? 0;
  return Math.min(Math.max(score / ROLES[seat].goal, 0), 1);
}

/**
 * クマまでの距離(m)。3人が3分の1ずつ縮めるので、全員が役目を果たさないと追いつけない。
 */
export function distanceOf(state: ChaseState): number {
  const total = SEATS.reduce((sum, seat) => sum + progressOf(state, seat), 0);
  // 小数の誤差で1m余らないように少し引き、-0 にならないように 0 以上にする
  return Math.max(
    0,
    Math.ceil(START_DISTANCE * (1 - total / SEATS.length) - 1e-9),
  );
}

/** 3人が網を投げた時刻が、そろっているかを返す。 */
export function isNetInSync(netTimes: readonly (number | null)[]): boolean {
  const times = netTimes.filter((time) => time !== null);
  return (
    times.length === SEATS.length &&
    Math.max(...times) - Math.min(...times) <= NET_WINDOW_MS
  );
}
