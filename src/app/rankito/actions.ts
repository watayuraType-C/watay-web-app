/**
 * RANKITO の Server Action(画面の操作から呼ぶ、サーバー側の関数)。
 * Server Action は、画面を通さずに直接呼べるので、すべてで次の順に確認する。
 * ログイン → 機能の権限 → 入力の検査(Zod)→ メンバー・管理者・状態の確認(repository.ts)。
 * 失敗は、例外ではなく、画面に表示できるメッセージの結果として返す。
 */
"use server";

import { z, type ZodType } from "zod";
import { validate, type ActionResult } from "@/features/game/action-result";
import {
  consumeDraftLimit,
  DRAFT_LIMIT_MESSAGE,
} from "@/features/game/draft-limit";
import {
  idSchema,
  MAX_REQUEST_LENGTH,
  tableNameSchema,
} from "@/features/game/schema";
import {
  DraftError,
  generateDraft,
  type Draft,
} from "@/features/rankito/ai-draft";
import {
  assertCanDraft,
  cancelRound,
  changeAdmin,
  confirmOrder,
  joinOrCreateTable,
  nextGame,
  RankitoError,
  reorderCards,
  revealNext,
  saveHint,
  startRound,
} from "@/features/rankito/repository";
import { requireRankitoUser } from "@/features/rankito/require-rankito-user";
import {
  hintSchema,
  orderSchema,
  revealedCountSchema,
  startRoundSchema,
} from "@/features/rankito/schema";

/**
 * ログインと権限の確認、入力の検査をしてから、操作を実行する。
 * 画面に表示してよい失敗(`RankitoError`・`DraftError`)だけを結果として返し、想定外の失敗は、そのまま投げる
 * (内部の情報を、画面に出さないため)。
 */
async function run<Input, Output>(
  schema: ZodType<Input>,
  value: unknown,
  action: (userId: string, input: Input) => Promise<Output>,
): Promise<ActionResult<Output>> {
  // 未ログイン・権限なしのときは、ここでリダイレクトされる(try の外に置く)
  const user = await requireRankitoUser();
  const input = validate(schema, value);
  if (!input.ok) return input;
  try {
    return { ok: true, data: await action(user.id, input.value) };
  } catch (error) {
    if (error instanceof RankitoError || error instanceof DraftError) {
      return { ok: false, error: error.message };
    }
    throw error;
  }
}

/** 操作の対象(テーブル)だけを受け取る操作の、入力の検査。 */
const tableOnly = z.object({ tableId: idSchema });

/** テーブル名を入力して、テーブルを作る、または参加する。成功したら、テーブルのIDを返す。 */
export async function joinTable(
  name: unknown,
): Promise<ActionResult<{ tableId: string }>> {
  return run(tableNameSchema, name, joinOrCreateTable);
}

/** 開始する(管理者だけ)。 */
export async function startRoundAction(
  tableId: unknown,
  form: unknown,
): Promise<ActionResult> {
  return run(
    tableOnly.extend({ form: startRoundSchema }),
    { tableId, form },
    async (userId, input) => {
      await startRound(userId, input.tableId, input.form);
      return undefined;
    },
  );
}

/** AIに、お題と両端の意味の下書きを考えてもらう(管理者だけ)。何も保存しない。 */
export async function draftTopicAction(
  tableId: unknown,
  request: unknown,
): Promise<ActionResult<Draft>> {
  return run(
    tableOnly.extend({
      request: z
        .string()
        .max(MAX_REQUEST_LENGTH, `希望は${MAX_REQUEST_LENGTH}文字までです`),
    }),
    { tableId, request },
    async (userId, input) => {
      // 管理者であることと、出題待ちであることを確かめてから、費用のかかる呼び出しをする
      await assertCanDraft(userId, input.tableId);
      if (!consumeDraftLimit(userId)) throw new DraftError(DRAFT_LIMIT_MESSAGE);
      return generateDraft(input.request);
    },
  );
}

/** 自分のたとえを保存する(今回の参加者だけ)。 */
export async function saveHintAction(
  tableId: unknown,
  hint: unknown,
): Promise<ActionResult> {
  return run(
    tableOnly.extend({ hint: hintSchema }),
    { tableId, hint },
    async (userId, input) => {
      await saveHint(userId, input.tableId, input.hint);
      return undefined;
    },
  );
}

/** カードを並べ替える(管理者だけ)。 */
export async function reorderCardsAction(
  tableId: unknown,
  order: unknown,
): Promise<ActionResult> {
  return run(
    tableOnly.extend({ order: orderSchema }),
    { tableId, order },
    async (userId, input) => {
      await reorderCards(userId, input.tableId, input.order);
      return undefined;
    },
  );
}

/** 並びを確定する(管理者だけ)。 */
export async function confirmOrderAction(
  tableId: unknown,
  order: unknown,
): Promise<ActionResult> {
  return run(
    tableOnly.extend({ order: orderSchema }),
    { tableId, order },
    async (userId, input) => {
      await confirmOrder(userId, input.tableId, input.order);
      return undefined;
    },
  );
}

/** このゲームを中止する(管理者だけ)。 */
export async function cancelRoundAction(
  tableId: unknown,
): Promise<ActionResult> {
  return run(tableOnly, { tableId }, async (userId, input) => {
    await cancelRound(userId, input.tableId);
    return undefined;
  });
}

/** 次の1枚をめくる(管理者だけ)。`seenCount` は、画面が知っている、開いた枚数。 */
export async function revealNextAction(
  tableId: unknown,
  seenCount: unknown,
): Promise<ActionResult> {
  return run(
    tableOnly.extend({ seenCount: revealedCountSchema }),
    { tableId, seenCount },
    async (userId, input) => {
      await revealNext(userId, input.tableId, input.seenCount);
      return undefined;
    },
  );
}

/** 次のゲームへ進む(管理者だけ)。 */
export async function nextGameAction(tableId: unknown): Promise<ActionResult> {
  return run(tableOnly, { tableId }, async (userId, input) => {
    await nextGame(userId, input.tableId);
    return undefined;
  });
}

/** 管理者を変更する(メンバーなら誰でも、メンバーの誰にでも)。 */
export async function changeAdminAction(
  tableId: unknown,
  newAdminUserId: unknown,
): Promise<ActionResult> {
  return run(
    tableOnly.extend({ newAdminUserId: idSchema }),
    { tableId, newAdminUserId },
    async (userId, input) => {
      await changeAdmin(userId, input.tableId, input.newAdminUserId);
      return undefined;
    },
  );
}
