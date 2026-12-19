/**
 * 登録画面の Server Action(画面の操作から呼ぶ、サーバー側の関数)。
 * 画面を通さず呼べるので、どの関数でも、最初にログインと権限を確認する。
 */
"use server";

import { z } from "zod";
import { requireRamenUser } from "@/features/ramen/require-ramen-user";
import {
  extractTaste,
  readFirstInput,
  type FirstInput,
} from "@/features/ramen/llm";
import { createLog } from "@/features/ramen/repository";
import {
  EMPTY_TASTE,
  type LogCreate,
  type Taste,
} from "@/features/ramen/schema";
import { searchShops, type Shop } from "@/lib/places";

/** 最初の入力文。1文に感想まで書けるように、検索語より長めにする。 */
const firstInputSchema = z.string().trim().min(1).max(500);

/** 味の特徴の整理に使う入力。 */
const tasteInputSchema = z.object({
  dishName: z.string().trim().min(1).max(100),
  comment: z.string().trim().min(1).max(2000),
});

/**
 * 入力文を読み取って、店の候補を検索する。検索に失敗した場合は `ok: false`。
 */
export async function findShops(
  text: string,
): Promise<
  { ok: true; shops: Shop[]; values: FirstInput["values"] } | { ok: false }
> {
  await requireRamenUser();
  try {
    const { shopQuery, values } = await readFirstInput(
      firstInputSchema.parse(text),
    );
    return { ok: true, shops: await searchShops(shopQuery), values };
  } catch (error) {
    // 原因を調べられるようにサーバーのログに残す。画面には詳しい内容を出さない
    console.error(error);
    return { ok: false };
  }
}

/**
 * 確認カードに表示するために、料理名と感想から味の特徴を整理する。
 */
export async function analyzeTaste(
  dishName: string,
  comment: string,
): Promise<Taste> {
  await requireRamenUser();
  const input = tasteInputSchema.safeParse({ dishName, comment });
  return input.success
    ? extractTaste(input.data.dishName, input.data.comment)
    : EMPTY_TASTE;
}

/**
 * 確認カードの内容を、ログイン中のユーザーの記録として保存する。
 */
export async function saveLog(input: LogCreate): Promise<{ ok: boolean }> {
  const user = await requireRamenUser();
  try {
    // 値の検査は createLog が行う
    await createLog(user.id, input);
    return { ok: true };
  } catch (error) {
    console.error(error);
    return { ok: false };
  }
}
