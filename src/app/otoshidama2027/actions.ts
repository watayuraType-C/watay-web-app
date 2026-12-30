/**
 * お年玉企画2027 の Server Action(画面の操作から呼ぶ、サーバー側の関数)。
 * Server Action は、画面を通さずに直接呼べるので、すべてで、ログインと役割を確認する。
 */
"use server";

import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { z } from "zod";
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
  // 開いていない挑戦(リセット直後の古い画面など)は、記録せずに map へ戻す
  const recorded = await recordClear(no);
  redirect(
    recorded && no === CHALLENGES.length
      ? "/otoshidama2027/ending"
      : "/otoshidama2027/map",
  );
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
