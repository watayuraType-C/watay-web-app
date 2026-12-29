/**
 * ゲームの Server Action(画面の操作から呼ぶ、サーバー側の関数)で共通の、結果の形と入力の検査。
 */
import type { ZodType } from "zod";

/** 操作の結果。失敗のときは、画面に表示するメッセージを持つ。 */
export type ActionResult<T = undefined> =
  { ok: true; data: T } | { ok: false; error: string };

/** 入力を検査する。不正なら、最初の問題を、画面に表示できるメッセージにして返す。 */
export function validate<T>(
  schema: ZodType<T>,
  value: unknown,
): { ok: true; value: T } | { ok: false; error: string } {
  const parsed = schema.safeParse(value);
  if (parsed.success) return { ok: true, value: parsed.data };
  return {
    ok: false,
    error: parsed.error.issues[0]?.message ?? "入力が正しくありません",
  };
}
