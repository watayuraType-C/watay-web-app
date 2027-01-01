/**
 * 1人用の「もう一度遊ぶ」のルール。DBに触れない処理だけを置いて、画面とテストの両方から使う。
 * 本番の挑戦とは別に、端末の中だけで進み、進捗やクリアの記録は変えない。
 */
import {
  type BearLevel,
  type BearRound,
  COUNTDOWN_MS,
  GOAL_YEN,
  isRoundOver,
  makeSchedule,
  takeAmount,
} from "./bear";
import { isAllCleared } from "./challenges";

/**
 * 1人用で遊べるかを返す。途中で開くと、先の挑戦のネタバレになるので、全部クリアした後だけにする。
 * 主催者は、当日の前に動きを確かめられるように、いつでも遊べる。
 */
export function canReplay(
  isHost: boolean,
  cleared: ReadonlySet<number>,
): boolean {
  return isHost || isAllCleared(cleared);
}

/** 1人で遊ぶ「クマから取り返せ」の状態。時刻は、端末の時計(performance.now)のミリ秒。 */
export type SoloBear = {
  round: BearRound;
  total: number;
  /** 押し始めた時刻(回の開始からのミリ秒)。押していなければ null。 */
  pressMs: number | null;
  /** この回の結果。まだなければ null。 */
  result: { amount: number; caught: boolean } | null;
};

/** 新しい回を作る。`total` は、前の回までの合計。 */
function nextRound(
  id: number,
  total: number,
  level: BearLevel,
  now: number,
  random: () => number,
): SoloBear {
  return {
    round: { id, level, startAt: now + COUNTDOWN_MS, ...makeSchedule(random) },
    total,
    pressMs: null,
    result: null,
  };
}

/** 選んだ難易度で、0円から始める。 */
export function startSoloBear(
  level: BearLevel,
  now: number,
  random: () => number,
): SoloBear {
  return nextRound(1, 0, level, now, random);
}

/** 押し始める。始まる前、起きた後、この回の結果が出た後は、何もしない。 */
export function pressSoloBear(game: SoloBear, now: number): SoloBear {
  const elapsed = now - game.round.startAt;
  if (elapsed < 0 || elapsed >= game.round.wakeMs) return game;
  if (game.result || game.pressMs !== null) return game;
  return { ...game, pressMs: elapsed };
}

/** 指を離す。起きた後まで押していたら捕まり、それまでの全額を失う。 */
export function releaseSoloBear(game: SoloBear, now: number): SoloBear {
  if (game.pressMs === null) return game;
  const { round, pressMs, total } = game;
  const releaseMs = now - round.startAt;
  const caught = releaseMs >= round.wakeMs;
  const amount = takeAmount(pressMs, releaseMs, round);
  return {
    ...game,
    total: caught ? 0 : total + amount,
    pressMs: null,
    result: { amount, caught },
  };
}

/** 時間を進める。押したまま起きたら捕まえ、結果を見せ終わったら次の回を始める。 */
export function advanceSoloBear(
  game: SoloBear,
  now: number,
  random: () => number,
): SoloBear {
  if (game.total >= GOAL_YEN) return game;
  const { round, pressMs, total } = game;
  if (pressMs !== null && now >= round.startAt + round.wakeMs) {
    return releaseSoloBear(game, now);
  }
  return isRoundOver(round, now)
    ? nextRound(round.id + 1, total, round.level, now, random)
    : game;
}
