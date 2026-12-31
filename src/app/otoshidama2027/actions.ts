/**
 * お年玉企画2027 の Server Action(画面の操作から呼ぶ、サーバー側の関数)。
 * Server Action は、画面を通さずに直接呼べるので、すべてで、ログインと役割を確認する。
 */
"use server";

import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { z } from "zod";
import {
  allHints,
  CHALLENGE3_NO,
  findHint,
  type Hint,
  isCorrectAnswer,
} from "@/features/otoshidama2027/challenge3";
import { CHALLENGES } from "@/features/otoshidama2027/challenges";
import { recordClear, resetClears } from "@/features/otoshidama2027/repository";
import {
  HOST_ROLE,
  requireOtoshidamaRole,
} from "@/features/otoshidama2027/require-user";

/** 画面から送られた挑戦の番号の検査。 */
const challengeNoSchema = z.number().int().min(1).max(CHALLENGES.length);

/** 挑戦をクリアとして記録して、map(最後の挑戦ならエンディング)へ進む。 */
export async function clearChallenge(value: number): Promise<void> {
  await requireOtoshidamaRole();
  const no = challengeNoSchema.parse(value);
  // 中身がある挑戦は、直接呼んで答えずにクリアできないように、断る
  if (no === CHALLENGE3_NO) {
    throw new Error("この挑戦は、回答してクリアしてください");
  }
  // 開いていない挑戦(リセット直後の古い画面など)は、記録せずに map へ戻す
  const recorded = await recordClear(no);
  redirect(
    recorded && no === CHALLENGES.length
      ? "/otoshidama2027/ending"
      : "/otoshidama2027/map",
  );
}

/** 画面から送られた文字(回答や暗証番号)の検査。長すぎる入力は扱わない。 */
const inputSchema = z.string().max(50);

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
  // 押した本人の map を、すぐ最初の状態にする(他の端末は、定期的な取り直しで反映される)
  refresh();
}
