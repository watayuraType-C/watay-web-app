/**
 * お年玉企画2027 の Server Action(画面の操作から呼ぶ、サーバー側の関数)。
 * Server Action は、画面を通さずに直接呼べるので、すべてで、ログインと役割を確認する。
 */
"use server";

import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { z } from "zod";
import {
  BEAR_LEVELS,
  type BearLevel,
  CHALLENGE2_NO,
  GOAL_YEN,
} from "@/features/otoshidama2027/bear";
import {
  beginHold,
  endHold,
  fillBearGoal,
  getBearState,
  resetBear,
  startBearRound,
} from "@/features/otoshidama2027/bear-repository";
import {
  CHALLENGE6_NO,
  DEFAULT_LEVEL,
  isRunCleared,
  type Level,
  LEVELS,
} from "@/features/otoshidama2027/chase";
import {
  endRunner,
  forceRunner,
  getChaseState,
  resetChase,
  startChase,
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
import { challengeStatus } from "@/features/otoshidama2027/challenges";
import {
  CHALLENGE5_NO,
  isQuizCleared,
  QUIZ_NUMBERS,
} from "@/features/otoshidama2027/quiz";
import {
  isCorrectQuizAnswer,
  quizTitle,
} from "@/features/otoshidama2027/quiz-answers";
import {
  getQuizSolved,
  recordQuizSolved,
  resetQuiz,
} from "@/features/otoshidama2027/quiz-repository";
import {
  getClearedSet,
  recordClear,
  resetClears,
} from "@/features/otoshidama2027/repository";
import {
  isPerSeat,
  PER_SEAT_CHALLENGES,
} from "@/features/otoshidama2027/seat-clears";
import {
  recordSeatClears,
  resetSeatClears,
} from "@/features/otoshidama2027/seat-clears-repository";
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

/** まだ開いていない挑戦なら map へ戻す。先回りして正解をためられないようにする。 */
async function requireOpen(challengeNo: number): Promise<void> {
  if (challengeStatus(challengeNo, await getClearedSet()) === "locked") {
    redirect("/otoshidama2027/map");
  }
}

/** 1人ずつ答える挑戦(1と3)で、正しければ、自分の正解を記録する。 */
async function answerAsSeat(
  challengeNo: number,
  formData: FormData,
  isCorrect: (answer: string) => boolean,
): Promise<{ wrong: boolean }> {
  const seat = await requireSeat();
  await requireOpen(challengeNo);
  const answer = inputSchema.safeParse(formData.get("answer"));
  if (!answer.success || !isCorrect(answer.data)) return { wrong: true };
  await recordSeatClears(challengeNo, [seat]);
  refresh();
  return { wrong: false };
}

/** 挑戦1に答える。3人とも正解すると、クリアになる。 */
export async function answerChallenge1(
  _previous: { wrong: boolean },
  formData: FormData,
): Promise<{ wrong: boolean }> {
  return answerAsSeat(CHALLENGE1_NO, formData, isCorrectAnswer1);
}

/** 挑戦3に答える。3人とも正解すると、クリアになる。 */
export async function answerChallenge3(
  _previous: { wrong: boolean },
  formData: FormData,
): Promise<{ wrong: boolean }> {
  return answerAsSeat(CHALLENGE3_NO, formData, isCorrectAnswer);
}

/** 挑戦1か3で、1人をクリア扱いにする。主催者だけ。 */
export async function forceSeatClear(
  challengeNo: number,
  seat: Seat,
): Promise<void> {
  await requireHost();
  const no = z.literal(PER_SEAT_CHALLENGES).parse(challengeNo);
  await requireOpen(no);
  await recordSeatClears(no, [z.enum(SEATS).parse(seat)]);
  refresh();
}

/** 挑戦1のヒントを返す。主催者だけが実行できる。 */
export async function getChallenge1Hints(): Promise<readonly string[]> {
  await requireHost();
  return CHALLENGE1_HINTS;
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
  await resetSeatClears();
  await deleteRound();
  await resetBear();
  await resetQuiz();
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

/** 挑戦2の、次の回を始める。主催者だけ。2回目からは、主催者の画面が自動で呼ぶ。 */
export async function startBearRoundAction(level: BearLevel): Promise<void> {
  await requireHost();
  const keys = Object.keys(BEAR_LEVELS) as [BearLevel, ...BearLevel[]];
  await startBearRound(z.enum(keys).parse(level));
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
}

/** 挑戦6の回のIDの検査。 */
const runIdSchema = z.uuid();

/** 挑戦6の新しい回を始める(全員やり直し)。主催者だけ。 */
export async function startChaseAction(level: Level): Promise<void> {
  await requireHost();
  const keys = Object.keys(LEVELS) as [Level, ...Level[]];
  await startChase(z.enum(keys).parse(level));
}

/** 3人全員が成功していたら、挑戦6をクリアとして記録する。 */
async function recordIfRunCleared(): Promise<void> {
  if (isRunCleared((await getChaseState()).runners)) {
    await recordClear(CHALLENGE6_NO);
  }
}

/** 挑戦6の、自分の結果(アウトかゴール)を記録する。 */
export async function reportChaseResult(
  runId: string,
  endedMs: number,
  finished: boolean,
): Promise<void> {
  const seat = await requireSeat();
  await endRunner(
    seat,
    runIdSchema.parse(runId),
    z.number().int().min(0).max(120_000).parse(endedMs),
    z.boolean().parse(finished),
  );
  await recordIfRunCleared();
}

/** 挑戦6の1人をクリア扱いにする。主催者だけ。 */
export async function forceChaseSuccess(seat: Seat): Promise<void> {
  await requireHost();
  await forceRunner(z.enum(SEATS).parse(seat));
  await recordIfRunCleared();
}

/** 挑戦5の問題の番号の検査。 */
const questionSchema = z.literal(QUIZ_NUMBERS);

/** 挑戦5の、1つの問題への回答の結果。`title` は、正解したときだけ入る。 */
export type QuizResult = { wrong: boolean; title: string | null };

/** 挑戦5の1問に答える。正解は人ごとに記録し、誰か1人が全問正解したら、クリアにする。 */
export async function answerQuiz(
  questionNo: number,
  _previous: QuizResult,
  formData: FormData,
): Promise<QuizResult> {
  const seat = await requireSeat();
  const no = questionSchema.parse(questionNo);
  await requireOpen(CHALLENGE5_NO);
  const answer = inputSchema.safeParse(formData.get("answer"));
  if (!answer.success || !isCorrectQuizAnswer(no, answer.data)) {
    return { wrong: true, title: null };
  }
  await recordQuizSolved(seat, no);
  if (isQuizCleared(await getQuizSolved())) await recordClear(CHALLENGE5_NO);
  refresh();
  return { wrong: false, title: quizTitle(no) };
}

/**
 * 挑戦を、チーム全体でクリア扱いにする。主催者だけ。
 * 結末の場面がある挑戦は、遊んでクリアしたときと同じ場面が始まるように、ゲームの状態も進める。
 */
export async function forceClear(challengeNo: number): Promise<void> {
  await requireHost();
  const no = z.number().int().parse(challengeNo);
  // まだ開いていない挑戦や、存在しない番号なら、何もしない
  if (!(await recordClear(no))) return;
  if (isPerSeat(no)) {
    await recordSeatClears(no, SEATS);
  } else if (no === CHALLENGE2_NO) {
    await fillBearGoal();
  } else if (no === CHALLENGE4_NO) {
    await getRound();
    await Promise.all(SEATS.map(forceSeat));
  } else if (no === CHALLENGE6_NO) {
    if (!(await getChaseState()).run) await startChase(DEFAULT_LEVEL);
    await Promise.all(SEATS.map(forceRunner));
  }
  refresh();
}
