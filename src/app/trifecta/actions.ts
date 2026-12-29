/**
 * trifecta の Server Action(画面の操作から呼ぶ、サーバー側の関数)。
 * Server Action は、画面を通さずに直接呼べるので、すべてで次の順に確認する。
 * ログイン → 機能の権限 → 入力の検査(Zod)→ メンバー・管理者・状態の確認(repository.ts)。
 * 失敗は、例外ではなく、画面に表示できるメッセージの結果として返す。
 */
"use server";

import { z, type ZodType } from "zod";
import { consumeRateLimit } from "@/lib/rate-limit";
import {
  DraftError,
  generateDraft,
  type Draft,
} from "@/features/trifecta/ai-draft";
import { requireTrifectaUser } from "@/features/trifecta/require-trifecta-user";
import {
  announceResult,
  assertCanDraft,
  cancelRound,
  changeAdmin,
  closeRound,
  joinOrCreateTable,
  nextGame,
  openPicks,
  startRound,
  submitPicks,
  TrifectaError,
} from "@/features/trifecta/repository";
import {
  idSchema,
  MAX_REQUEST_LENGTH,
  picksSchema,
  startRoundSchema,
  tableNameSchema,
} from "@/features/trifecta/schema";

/** 操作の結果。失敗のときは、画面に表示するメッセージを持つ。 */
export type ActionResult<T = undefined> =
  { ok: true; data: T } | { ok: false; error: string };

/** 入力を検査する。不正なら、最初の問題を、画面に表示できるメッセージにして返す。 */
function validate<T>(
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

/**
 * ログインと権限を確認してから、操作を実行する。
 * 画面に表示してよい失敗(`TrifectaError`)だけを結果として返し、想定外の失敗は、そのまま投げる
 * (内部の情報を、画面に出さないため)。
 */
async function run<T>(
  action: (userId: string) => Promise<T>,
): Promise<ActionResult<T>> {
  // 未ログイン・権限なしのときは、ここでリダイレクトされる(try の外に置く)
  const user = await requireTrifectaUser();
  try {
    return { ok: true, data: await action(user.id) };
  } catch (error) {
    if (error instanceof TrifectaError) {
      return { ok: false, error: error.message };
    }
    throw error;
  }
}

/** テーブル名を入力して、テーブルを作る、または参加する。成功したら、テーブルのIDを返す。 */
export async function joinTable(
  name: unknown,
): Promise<ActionResult<{ tableId: string }>> {
  const input = validate(tableNameSchema, name);
  if (!input.ok) {
    await requireTrifectaUser();
    return input;
  }
  return run(async (userId) => {
    const { tableId } = await joinOrCreateTable(userId, input.value);
    return { tableId };
  });
}

/** 出題する(管理者だけ)。 */
export async function startRoundAction(
  tableId: unknown,
  form: unknown,
): Promise<ActionResult> {
  const id = validate(idSchema, tableId);
  const input = validate(startRoundSchema, form);
  if (!id.ok || !input.ok) {
    await requireTrifectaUser();
    return !input.ok ? input : { ok: false, error: "入力が正しくありません" };
  }
  return run(async (userId) => {
    await startRound(userId, id.value, input.value);
    return undefined;
  });
}

/** AIに頼める回数。1人あたり、この時間のあいだに、この回数まで(費用の使いすぎを防ぐ)。 */
const DRAFT_LIMIT = 5;
const DRAFT_WINDOW_MS = 60_000;

/**
 * AIに、質問と選択肢7つの下書きを考えてもらう(管理者だけ)。
 * 何も保存しない。返した下書きを画面のフォームに入れるのは、画面の側。
 */
export async function draftRoundAction(
  tableId: unknown,
  request: unknown,
): Promise<ActionResult<Draft>> {
  const id = validate(idSchema, tableId);
  const text = validate(
    z
      .string()
      .max(MAX_REQUEST_LENGTH, `希望は${MAX_REQUEST_LENGTH}文字までです`),
    request,
  );
  if (!id.ok || !text.ok) {
    await requireTrifectaUser();
    return !text.ok ? text : { ok: false, error: "入力が正しくありません" };
  }
  return run(async (userId) => {
    // 管理者であることと、出題待ちであることを確かめてから、費用のかかる呼び出しをする
    await assertCanDraft(userId, id.value);
    if (!consumeRateLimit(`draft:${userId}`, DRAFT_LIMIT, DRAFT_WINDOW_MS)) {
      throw new TrifectaError(
        "INVALID_STATE",
        "短い時間に、何度も頼めません。少し待ってから、もう一度お試しください",
      );
    }
    try {
      return await generateDraft(text.value);
    } catch (error) {
      if (error instanceof DraftError) {
        throw new TrifectaError("INVALID_STATE", error.message);
      }
      throw error;
    }
  });
}

/** 自分の回答(上位3つ)を保存する。 */
export async function submitPicksAction(
  tableId: unknown,
  picks: unknown,
): Promise<ActionResult> {
  const id = validate(idSchema, tableId);
  const input = validate(picksSchema, picks);
  if (!id.ok || !input.ok) {
    await requireTrifectaUser();
    return !input.ok ? input : { ok: false, error: "入力が正しくありません" };
  }
  return run(async (userId) => {
    await submitPicks(userId, id.value, input.value);
    return undefined;
  });
}

/** 締め切る(管理者だけ)。 */
export async function closeRoundAction(
  tableId: unknown,
): Promise<ActionResult> {
  const id = validate(idSchema, tableId);
  if (!id.ok) {
    await requireTrifectaUser();
    return id;
  }
  return run(async (userId) => {
    await closeRound(userId, id.value);
    return undefined;
  });
}

/** 回答公開で、参加者1人の枠を開ける(管理者だけ)。 */
export async function openPicksAction(
  tableId: unknown,
  targetUserId: unknown,
): Promise<ActionResult> {
  const id = validate(idSchema, tableId);
  const target = validate(idSchema, targetUserId);
  if (!id.ok || !target.ok) {
    await requireTrifectaUser();
    return { ok: false, error: "入力が正しくありません" };
  }
  return run(async (userId) => {
    await openPicks(userId, id.value, target.value);
    return undefined;
  });
}

/** 回答公開を終えて、正解発表へ進む(管理者だけ)。 */
export async function announceResultAction(
  tableId: unknown,
): Promise<ActionResult> {
  const id = validate(idSchema, tableId);
  if (!id.ok) {
    await requireTrifectaUser();
    return id;
  }
  return run(async (userId) => {
    await announceResult(userId, id.value);
    return undefined;
  });
}

/** このゲームを中止する(管理者だけ。オーナーが未回答のときだけ)。 */
export async function cancelRoundAction(
  tableId: unknown,
): Promise<ActionResult> {
  const id = validate(idSchema, tableId);
  if (!id.ok) {
    await requireTrifectaUser();
    return id;
  }
  return run(async (userId) => {
    await cancelRound(userId, id.value);
    return undefined;
  });
}

/** 次のゲームへ進む(管理者だけ)。 */
export async function nextGameAction(tableId: unknown): Promise<ActionResult> {
  const id = validate(idSchema, tableId);
  if (!id.ok) {
    await requireTrifectaUser();
    return id;
  }
  return run(async (userId) => {
    await nextGame(userId, id.value);
    return undefined;
  });
}

/** 管理者を変更する(メンバーなら誰でも、メンバーの誰にでも)。 */
export async function changeAdminAction(
  tableId: unknown,
  newAdminUserId: unknown,
): Promise<ActionResult> {
  const id = validate(idSchema, tableId);
  const target = validate(idSchema, newAdminUserId);
  if (!id.ok || !target.ok) {
    await requireTrifectaUser();
    return { ok: false, error: "入力が正しくありません" };
  }
  return run(async (userId) => {
    await changeAdmin(userId, id.value, target.value);
    return undefined;
  });
}
