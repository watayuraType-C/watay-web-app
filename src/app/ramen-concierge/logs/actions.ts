/**
 * 記録の管理の Server Action(画面の操作から呼ぶ、サーバー側の関数)。
 * 画面を通さず呼べるので、最初に権限を確認し、自分の記録だけを対象にする。
 */
"use server";

import { revalidatePath } from "next/cache";
import { requireRamenUser } from "@/features/ramen/require-ramen-user";
import { deleteLog, updateLog } from "@/features/ramen/repository";
import type { LogUpdate } from "@/features/ramen/schema";

/**
 * 修正した内容を保存する。対象が無い場合や、値が正しくない場合は `ok: false`。
 */
export async function saveChanges(
  id: string,
  input: LogUpdate,
): Promise<{ ok: boolean }> {
  const user = await requireRamenUser();
  try {
    const ok = await updateLog(user.id, id, input);
    revalidatePath("/ramen-concierge/logs");
    return { ok };
  } catch (error) {
    console.error(error);
    return { ok: false };
  }
}

/**
 * 記録を削除する。対象が無い場合は `ok: false`。
 */
export async function removeLog(id: string): Promise<{ ok: boolean }> {
  const user = await requireRamenUser();
  try {
    const ok = await deleteLog(user.id, id);
    revalidatePath("/ramen-concierge/logs");
    return { ok };
  } catch (error) {
    console.error(error);
    return { ok: false };
  }
}
