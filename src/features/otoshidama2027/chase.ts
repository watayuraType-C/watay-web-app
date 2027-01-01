/**
 * 挑戦6(悪いクマを追え)のルール。DBに触れない処理だけを置いて、画面とテストの両方から使う。
 *
 * 長さの単位は「舞台の幅を100」とした値、時間は追跡が始まってからのミリ秒。
 */
import { type Seat, SEATS } from "./timer";

/** 挑戦6の番号。 */
export const CHALLENGE6_NO = 6;

/** 開始ボタンから、走り始めるまでの時間(3、2、1を見せる)。 */
export const CHASE_COUNTDOWN_MS = 3000;

/** 走り切るまでの時間。どの難易度でも同じ。 */
export const CHASE_MS = 45_000;

/**
 * 難易度。`speed` は、走り始めと走り終わりの速さ(1秒に進む長さ)、`obstacles` は障害物の数。
 * 障害物は45個くらいが上限。これより増やすと、着地してから次に跳ぶ間がなくなる。
 */
export const LEVELS = {
  normal: { label: "ふつう", speed: [70, 150], obstacles: 30 },
  hard: { label: "むずかしい", speed: [85, 165], obstacles: 38 },
  oni: { label: "鬼", speed: [100, 180], obstacles: 45 },
} as const;

/** 難易度のキー。 */
export type Level = keyof typeof LEVELS;

/** 最初に選ばれている難易度。 */
export const DEFAULT_LEVEL: Level = "hard";

/**
 * 障害物の種類。画像 `chase-<種類>.webp` を使う。
 * お年玉は「取ってはいけない」と勘違いさせるので、障害物にしない。
 */
export const OBSTACLE_KINDS = ["banana", "cone", "rock"] as const;

/** 追いかけるバイクの、中心の位置(左端からの長さ)。 */
export const PLAYER_X = 18;

/** 障害物との中心の差がこれより近いと、重なったとみなす。見た目より少し甘くしている。 */
const HIT_HALF_WIDTH = 8;

/** 1回のジャンプで、空中にいる時間。 */
export const JUMP_MS = 600;

/** 着地の直前に押しても無視されないように、次のジャンプを予約できる時間。 */
const BUFFER_MS = 150;

/** この高さ(ジャンプの頂点を1とする)より上にいれば、障害物を越えられる。 */
const CLEAR_HEIGHT = 0.35;

/** 1つの障害物。`at` は走り始めからの長さ。 */
export type Obstacle = { at: number; kind: (typeof OBSTACLE_KINDS)[number] };

/** 走り始めから `ms` 後までに進んだ長さ。走るほど速くなる。 */
export function travelled(level: Level, ms: number): number {
  const [from, to] = LEVELS[level].speed;
  const seconds = ms / 1000;
  const acceleration = (to - from) / (CHASE_MS / 1000);
  return from * seconds + (acceleration * seconds * seconds) / 2;
}

/** 文字列から、毎回同じ順番の乱数(0以上1未満)を作る。 */
function seededRandom(seed: string): () => number {
  let state = 0;
  for (const char of seed) {
    state = (Math.imul(state, 31) + char.charCodeAt(0)) | 0;
  }
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value ^= value + Math.imul(value ^ (value >>> 7), 61 | value);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/** 最初と最後の障害物が来る時刻。走り始めに構える時間と、ゴール前の余裕を残す。 */
const COURSE_MS = { from: 2500, to: CHASE_MS - 1200 } as const;

/** 間隔のばらつき。0.5 なら、一番長い間隔が、一番短い間隔の1.5倍まで。 */
const GAP_SPREAD = 0.5;

/**
 * 障害物の並びを作る。回のIDから決めるので、3人のスマホで同じ並びになる。
 * 長さではなく「何秒後に来るか」で間隔を決めて、速くなっても跳び直す時間が残るようにする。
 */
export function makeCourse(runId: string, level: Level): Obstacle[] {
  const random = seededRandom(runId);
  const gaps = Array.from(
    { length: LEVELS[level].obstacles - 1 },
    () => 1 + random() * GAP_SPREAD,
  );
  // ばらつかせた間隔を、全体の時間にぴったり収まるように伸び縮みさせて、数を必ず同じにする
  const scale =
    (COURSE_MS.to - COURSE_MS.from) / gaps.reduce((sum, gap) => sum + gap, 0);
  let ms: number = COURSE_MS.from;
  return [0, ...gaps].map((gap) => {
    ms += gap * scale;
    const kind = OBSTACLE_KINDS[Math.floor(random() * OBSTACLE_KINDS.length)];
    return { at: travelled(level, ms), kind };
  });
}

/** ジャンプを足した一覧を返す。空中で押した分は、着地の直前だけ予約にする。 */
export function addJump(jumps: readonly number[], ms: number): number[] {
  const last = jumps.at(-1);
  if (last === undefined) return [ms];
  const landing = last + JUMP_MS;
  if (ms >= landing) return [...jumps, ms];
  return ms >= landing - BUFFER_MS ? [...jumps, landing] : [...jumps];
}

/** `ms` の時点の高さ(地面が0、頂点が1)。 */
export function heightAt(jumps: readonly number[], ms: number): number {
  const start = jumps.findLast((jump) => jump <= ms);
  if (start === undefined || ms >= start + JUMP_MS) return 0;
  const progress = (ms - start) / JUMP_MS;
  return 4 * progress * (1 - progress);
}

/** `ms` の時点で、障害物にぶつかっているかを返す。 */
export function isHit(
  level: Level,
  course: readonly Obstacle[],
  jumps: readonly number[],
  ms: number,
): boolean {
  if (heightAt(jumps, ms) >= CLEAR_HEIGHT) return false;
  const position = travelled(level, ms);
  return course.some(({ at }) => Math.abs(at - position) < HIT_HALF_WIDTH);
}

/** `ms` の時点で、跳び越え終わった障害物の数を返す。 */
export function passedCount(
  level: Level,
  course: readonly Obstacle[],
  ms: number,
): number {
  const position = travelled(level, ms);
  return course.filter(({ at }) => at + HIT_HALF_WIDTH < position).length;
}

/** 画面に表示する、席の状況。 */
export type RunnerStatus = "running" | "success" | "failed";

/** 1つの席の記録。`endedMs` は、アウトかゴールになった時間。 */
export type Runner = {
  seat: string;
  endedMs: number | null;
  finished: boolean;
  forced: boolean;
};

/** 席の状況を決める。主催者がクリア扱いにした場合は、記録に関係なく成功。 */
export function runnerStatus(runner: Omit<Runner, "seat">): RunnerStatus {
  if (runner.forced || runner.finished) return "success";
  return runner.endedMs === null ? "running" : "failed";
}

/** 同じ回で、3人全員が成功したかを返す。 */
export function isRunCleared(runners: readonly Runner[]): boolean {
  return (
    runners.length === SEATS.length &&
    runners.every((runner) => runnerStatus(runner) === "success")
  );
}

/** 画面に返す、挑戦6の状態。時刻は、すべてミリ秒。 */
export type ChaseState = {
  serverNow: number;
  run: { runId: string; level: Level; startAt: number } | null;
  runners: (Runner & { seat: Seat })[];
};
