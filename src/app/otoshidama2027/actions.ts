/**
 * お年玉企画2027 の Server Action(画面の操作から呼ぶ、サーバー側の関数)。
 * Server Action は、画面を通さずに直接呼べるので、すべてで、ログインと役割を確認する。
 */
"use server";

import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { z } from "zod";
import { CHALLENGE2_NO, GOAL_YEN } from "@/features/otoshidama2027/bear";
import {
  beginHold,
  endHold,
  getBearState,
  resetBear,
  startBearRound,
} from "@/features/otoshidama2027/bear-repository";
import { CHALLENGE5_NO, distanceOf, ROLES } from "@/features/otoshidama2027/chase";
import {
  captureBear,
  getChaseState,
  resetChase,
  setScore,
  startChase,
  throwNet,
} from "@/features/otoshidama2027/chase-repository";
import {
  CHALLENGE1_HINTS,
  CHALLENGE1_NO,
  isCorrectAnswer1,
} from "@/features/otoshidama2027/challenge1";
import {
  allHints,
  CHALLENGE3_NO,
  findHint,
  type Hint,
  isCorrectAnswer,
} from "@/features/otoshidama2027/challenge3";
import { recordClear, resetClears } from "@/features/otoshidama2027/repository";
import {
  HOST_ROLE,
  requireOtoshidamaRole,
} from "@/features/otoshidama2027/require-user";
import {
  CHALLENGE4_NO,
  DIFFICULTIES,
  type Difficulty,
  isRoundCleared,
  isSeat,
  roundToCentiseconds,
  type Seat,
  SEATS,
} from "@/features/otoshidama2027/timer";
import {
  deleteRound,
  forceSeat,
  getRound,
  setDifficulty,
  startNewRound,
  startSeat,
  stopSeat,
} from "@/features/otoshidama2027/timer-repository";

/** 画面から送られた文字(回答や暗証番号)の検査。長すぎる入力は扱わない。 */
const inputSchema = z.string().max(50);

/** 挑戦1の回答が正しければ、クリアを記録して map へ進む。 */
export async function answerChallenge1(
  _previous: { wrong: boolean },
  formData: FormData,
): Promise<{ wrong: boolean }> {
  await requireOtoshidamaRole();
  const answer = inputSchema.safeParse(formData.get("answer"));
  if (!answer.success || !isCorrectAnswer1(answer.data)) {
    return { wrong: true };
  }
  await recordClear(CHALLENGE1_NO);
  redirect("/otoshidama2027/map");
}

/** 挑戦1のヒントを返す。主催者だけが実行できる。 */
export async function getChallenge1Hints(): Promise<readonly string[]> {
  await requireHost();
  return CHALLENGE1_HINTS;
}

/** 挑戦3の回答が正しければ、クリアを記録して map へ進む。 */
export async function answerChallenge3(
  _previous: { wrong: boolean },
  formData: FormData,
): Promise<{ wrong: boolean }> {
  await requireOtoshidamaRole();
  const answer = inputSchema.safeParse(formData.get("answer"));
  if (!answer.success || !isCorrectAnswer(answer.data)) {
    return { wrong: true };
  }
  // 順番の確認は recordClear が行う。開いていなければ、記録されずに map へ戻る
  await recordClear(CHALLENGE3_NO);
  redirect("/otoshidama2027/map");
}

/** 挑戦3の暗証番号が、自分の役割のものなら、ヒントを返す。 */
export async function openHint(
  _previous: { hint: Hint | null; wrong: boolean },
  formData: FormData,
): Promise<{ hint: Hint | null; wrong: boolean }> {
  const role = await requireOtoshidamaRole();
  const pin = inputSchema.safeParse(formData.get("pin"));
  const hint = pin.success ? findHint(role, pin.data) : null;
  return { hint, wrong: hint === null };
}

/** 挑戦3のすべてのヒントを返す。主催者だけが実行できる。 */
export async function getAllHints(): Promise<Hint[]> {
  if ((await requireOtoshidamaRole()) !== HOST_ROLE) {
    throw new Error("ヒントをすべて見る権限がありません");
  }
  return allHints();
}

/** 進捗をリセットする。主催者だけが実行できる。 */
export async function resetProgress(): Promise<void> {
  // ボタンを隠すだけでは直接呼べてしまうので、ここでも役割を確認する
  if ((await requireOtoshidamaRole()) !== HOST_ROLE) {
    throw new Error("進捗をリセットする権限がありません");
  }
  await resetClears();
  await deleteRound();
  await resetBear();
  await resetChase();
  // 押した本人の map を、すぐ最初の状態にする(他の端末は、定期的な取り直しで反映される)
  refresh();
}

/** 回のIDの検査。 */
const roundIdSchema = z.uuid();

/** 挑戦4の、参加者の席を返す。席のない役割(主催者)は断る。 */
async function requireSeat(): Promise<Seat> {
  const role = await requireOtoshidamaRole();
  if (!isSeat(role)) throw new Error("参加者の席がありません");
  return role;
}

/** 主催者でなければ断る。 */
async function requireHost(): Promise<void> {
  if ((await requireOtoshidamaRole()) !== HOST_ROLE) {
    throw new Error("主催者だけが操作できます");
  }
}

/** 3人全員が成功していたら、挑戦4をクリアとして記録する。 */
async function recordIfRoundCleared(): Promise<void> {
  if (isRoundCleared(await getRound())) await recordClear(CHALLENGE4_NO);
}

/** 自分の時計のスタートを記録する。すでに挑戦していたら false。 */
export async function startTimer(roundId: string): Promise<boolean> {
  const seat = await requireSeat();
  const started = await startSeat(seat, roundIdSchema.parse(roundId));
  refresh();
  return started;
}

/**
 * 自分の時計を止めた時間(ミリ秒)を記録する。
 * 時間は、通信の遅れの影響を受けないように、端末で測った値を使う。
 */
export async function stopTimer(roundId: string, ms: number): Promise<void> {
  const seat = await requireSeat();
  const stoppedMs = roundToCentiseconds(
    z.number().min(0).max(3_600_000).parse(ms),
  );
  await stopSeat(seat, roundIdSchema.parse(roundId), stoppedMs);
  await recordIfRoundCleared();
  refresh();
}

/** 3人全員の再挑戦を始める。主催者だけ。 */
export async function retryTimer(): Promise<void> {
  await requireHost();
  await startNewRound();
  refresh();
}

/** 1人を成功にする。主催者だけ。 */
export async function forceTimerSuccess(seat: Seat): Promise<void> {
  await requireHost();
  await forceSeat(z.enum(SEATS).parse(seat));
  await recordIfRoundCleared();
  refresh();
}

/** 次の回からの難易度を変える。主催者だけ。 */
export async function changeDifficulty(value: Difficulty): Promise<void> {
  await requireHost();
  const keys = Object.keys(DIFFICULTIES) as [Difficulty, ...Difficulty[]];
  await setDifficulty(z.enum(keys).parse(value));
  refresh();
}

/** 挑戦2の回のIDの検査。 */
const bearRoundSchema = z.number().int().positive();

/** 挑戦2の時刻(回の開始からのミリ秒)の検査。 */
const bearTimeSchema = z.number().min(-60_000).max(60_000);

/** 挑戦2の、次の回を始める。主催者だけ。 */
export async function startBearRoundAction(): Promise<void> {
  await requireHost();
  await startBearRound();
}

/** 挑戦2で、ボタンを押し始めたことを記録する。 */
export async function beginBearHold(roundId: number): Promise<void> {
  const seat = await requireSeat();
  await beginHold(seat, bearRoundSchema.parse(roundId));
}

/** 挑戦2で、指を離した結果を記録する。目標に届いたら、クリアにする。 */
export async function endBearHold(
  roundId: number,
  pressMs: number,
  releaseMs: number,
): Promise<void> {
  const seat = await requireSeat();
  await endHold(
    seat,
    bearRoundSchema.parse(roundId),
    bearTimeSchema.parse(pressMs),
    bearTimeSchema.parse(releaseMs),
  );
  if ((await getBearState()).total >= GOAL_YEN) {
    await recordClear(CHALLENGE2_NO);
  }
}

/** 挑戦2を0円に戻して、もう一度遊ぶ。主催者だけ。クリアの記録は残る。 */
export async function restartBear(): Promise<void> {
  await requireHost();
  await resetBear();
  await resetChase();
}

/** 挑戦5の回のIDの検査。 */
const runIdSchema = z.uuid();

/** 挑戦5の追跡を始める(やり直す)。主催者だけ。 */
export async function startChaseAction(): Promise<void> {
  await requireHost();
  await startChase();
}

/** 挑戦5の、自分の役目の成功の数を記録する。 */
export async function updateChaseScore(
  runId: string,
  score: number,
): Promise<void> {
  const seat = await requireSeat();
  await setScore(
    seat,
    runIdSchema.parse(runId),
    z.number().int().min(0).max(1000).parse(score),
  );
}

/** 挑戦5で網を投げる。3人そろえば、クリアにする。 */
export async function throwChaseNet(
  runId: string,
  pressedAt: number,
): Promise<void> {
  const seat = await requireSeat();
  const captured = await throwNet(
    seat,
    runIdSchema.parse(runId),
    Math.round(z.number().min(0).max(8e12).parse(pressedAt)),
  );
  if (captured) await recordClear(CHALLENGE5_NO);
}

/** 挑戦5で詰まったときの手助け。追いつく前は距離を0にし、追いついた後は捕まえる。主催者だけ。 */
export async function forceChase(): Promise<void> {
  await requireHost();
  const state = await getChaseState();
  if (!state.run) return;
  if (distanceOf(state) > 0) {
    for (const seat of SEATS) {
      await setScore(seat, state.run.runId, ROLES[seat].goal);
    }
    return;
  }
  await captureBear();
  await recordClear(CHALLENGE5_NO);
}
