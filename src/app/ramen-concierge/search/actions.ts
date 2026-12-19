/**
 * 検索画面の Server Action(画面の操作から呼ぶ、サーバー側の関数)。
 */
"use server";

import { z } from "zod";
import {
  recommendShops,
  type Recommendation,
} from "@/features/ramen/recommend";
import { requireRamenUser } from "@/features/ramen/require-ramen-user";
import { driveMinutesSchema, originSchema } from "@/features/ramen/search-area";
import { searchAreas, type Area } from "@/lib/places";

/** 入力の検査。長すぎる入力は受け付けない。 */
const inputSchema = z.object({
  origin: originSchema,
  minutes: driveMinutesSchema,
  mood: z.string().trim().max(200),
});

/**
 * 駅名・地名の入力から、出発地の候補を探す。失敗したら null(画面で、やり直してもらう)。
 */
export async function findAreas(query: string): Promise<Area[] | null> {
  await requireRamenUser();
  const parsed = z.string().trim().min(1).max(100).safeParse(query);
  if (!parsed.success) return [];
  try {
    return await searchAreas(parsed.data);
  } catch (error) {
    console.error(
      "area search failed:",
      error instanceof Error ? error.message : "unknown error",
    );
    return null;
  }
}

/**
 * ログイン中のユーザーの記録をもとに、店を2件提案する。
 * 座標は、このリクエストの間だけ使い、保存もログ出力もしない。
 */
export async function searchRamen(
  origin: unknown,
  minutes: unknown,
  mood: string,
): Promise<Recommendation | { status: "error" }> {
  const user = await requireRamenUser();
  try {
    const input = inputSchema.parse({ origin, minutes, mood });
    return await recommendShops(
      user.id,
      input.origin,
      input.minutes,
      input.mood,
    );
  } catch (error) {
    // 回答の内容は、規約によりログに残さない。原因の種類だけを残す
    console.error(
      "search failed:",
      error instanceof Error ? error.message : "unknown error",
    );
    return { status: "error" };
  }
}
