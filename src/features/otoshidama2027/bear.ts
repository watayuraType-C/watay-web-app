/**
 * 挑戦2(クマから取り返せ)のルール。DBに触れない処理だけを置いて、画面とサーバーとテストから使う。
 */

/** 挑戦2の番号。 */
export const CHALLENGE2_NO = 2;

/** 取り返す目標の金額(円)。 */
export const GOAL_YEN = 10000;

/**
 * 難易度。`yenPerSecond2` は、押した秒数の2乗に掛ける金額で、小さいほどゆっくり貯まる。
 * 貯まるのが遅いと、1万円までに粘る回数が増えて、捕まりやすくなる。
 */
export const BEAR_LEVELS = {
  easy: { label: "やさしい", yenPerSecond2: 50 },
  normal: { label: "ふつう", yenPerSecond2: 30 },
  hard: { label: "むずかしい", yenPerSecond2: 20 },
} as const;

/** 難易度のキー。 */
export type BearLevel = keyof typeof BEAR_LEVELS;

/** 最初に選ばれている難易度。 */
export const DEFAULT_BEAR_LEVEL: BearLevel = "hard";

/** スタートを押してから、全員が始められるまでの時間(ミリ秒)。 */
export const COUNTDOWN_MS = 4000;

/** クマが起きるまでの時間の範囲(ミリ秒)。 */
export const WAKE_MS = { min: 4000, max: 12000 } as const;

/** 片目を開けている時間(ミリ秒)。 */
export const PEEK_MS = 700;

/** 起きてから、次の回が始まるまでの時間(ミリ秒)。結果を見る時間と、通信の遅れを見込む。 */
export const RESULT_MS = 3000;

/** 1回の予定。時刻は、サーバーの時計のミリ秒。 */
export type BearRound = {
  id: number;
  startAt: number;
  wakeMs: number;
  peeksMs: number[];
  level: BearLevel;
};

/** 画面に返す、挑戦2の状態。 */
export type BearState = {
  serverNow: number;
  round: BearRound | null;
  /** 今の回の記録。`amount` が null の間は、押している。`caught` は、起きた瞬間に押していた人。 */
  takes: { seat: string; amount: number | null; caught: boolean }[];
  total: number;
};

/** クマの様子。 */
export type BearPhase = "countdown" | "sleeping" | "peeking" | "awake";

/** 押し続けた時間から、金額を決める。長いほど速く増え、100円単位に切り捨てる。 */
export function amountFor(heldMs: number, level: BearLevel): number {
  const seconds = Math.max(heldMs, 0) / 1000;
  return (
    Math.floor((BEAR_LEVELS[level].yenPerSecond2 * seconds * seconds) / 100) *
    100
  );
}

/**
 * 持ち帰れる金額を返す。時刻は、回の開始からのミリ秒。
 * クマが起きる前に離していなければ 0(捕まった)。開始前から押していた分は数えない。
 */
export function takeAmount(
  pressMs: number,
  releaseMs: number,
  { wakeMs, level }: Pick<BearRound, "wakeMs" | "level">,
): number {
  if (releaseMs >= wakeMs) return 0;
  return amountFor(releaseMs - Math.max(pressMs, 0), level);
}

/** その時刻の、クマの様子を返す。 */
export function phaseAt(
  round: Pick<BearRound, "startAt" | "wakeMs" | "peeksMs">,
  now: number,
): BearPhase {
  const elapsed = now - round.startAt;
  if (elapsed < 0) return "countdown";
  if (elapsed >= round.wakeMs) return "awake";
  return round.peeksMs.some((at) => elapsed >= at && elapsed < at + PEEK_MS)
    ? "peeking"
    : "sleeping";
}

/** 次の回を始められるかを返す。 */
export function isRoundOver(
  round: Pick<BearRound, "startAt" | "wakeMs"> | null,
  now: number,
): boolean {
  return !round || now >= round.startAt + round.wakeMs + RESULT_MS;
}

/**
 * 起きる時刻と、片目を開ける時刻を決める。`random` は 0以上1未満の乱数を返す関数。
 * 予告を見てから離せば必ず助かる、とならないように、起きる直前の予告は半分の回だけにし、
 * ほかに、寝直す「フェイント」を混ぜる。
 */
export function makeSchedule(random: () => number) {
  const wakeMs = Math.round(
    WAKE_MS.min + random() * (WAKE_MS.max - WAKE_MS.min),
  );
  const peeksMs: number[] = [];
  // フェイントは、起きる時刻と重ならない範囲に入れる
  if (random() < 0.7) {
    peeksMs.push(Math.round(1000 + random() * (wakeMs - 3000)));
  }
  if (random() < 0.5) peeksMs.push(wakeMs - PEEK_MS);
  return { wakeMs, peeksMs };
}
