/**
 * 登録画面の Server Action(画面の操作から呼ぶ、サーバー側の関数)。
 * 画面を通さず呼べるので、どの関数でも、最初にログインと権限を確認する。
 */
"use server";

import { z } from "zod";
import { requireRamenUser } from "@/features/ramen/require-ramen-user";
import { createLog } from "@/features/ramen/repository";
import { EMPTY_TASTE } from "@/features/ramen/schema";
import { searchShops, type Shop } from "@/lib/places";

/** 店の検索語。長すぎる入力は受け付けない。 */
const querySchema = z.string().trim().min(1).max(100);

/**
 * 店の候補を検索する。失敗した場合は `ok: false`。
 */
export async function findShops(
  query: string,
): Promise<{ ok: true; shops: Shop[] } | { ok: false }> {
  await requireRamenUser();
  try {
    return { ok: true, shops: await searchShops(querySchema.parse(query)) };
  } catch (error) {
    // 原因を調べられるようにサーバーのログに残す。画面には詳しい内容を出さない
    console.error(error);
    return { ok: false };
  }
}

/**
 * 確認カードの内容を、ログイン中のユーザーの記録として保存する。
 */
export async function saveLog(input: {
  placeId: string;
  dishName: string;
  rating: number;
  comment: string;
}): Promise<{ ok: boolean }> {
  const user = await requireRamenUser();
  try {
    // 値の検査は createLog が行う。味の特徴は、まだ感想から整理していないので空にする
    await createLog(user.id, { ...input, taste: EMPTY_TASTE });
    return { ok: true };
  } catch (error) {
    console.error(error);
    return { ok: false };
  }
}
