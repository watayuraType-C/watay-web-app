/**
 * 検索画面の Server Action(画面の操作から呼ぶ、サーバー側の関数)。
 */
"use server";

import { z } from "zod";
import { recommendShops, type Recommendation } from "@/features/ramen/recommend";
import { requireRamenUser } from "@/features/ramen/require-ramen-user";

/** 入力の検査。長すぎる入力は受け付けない。 */
const inputSchema = z.object({
  place: z.string().trim().min(1).max(100),
  mood: z.string().trim().max(200),
});

/**
 * ログイン中のユーザーの記録をもとに、店を2件提案する。
 */
export async function searchRamen(
  place: string,
  mood: string,
): Promise<Recommendation | { status: "error" }> {
  const user = await requireRamenUser();
  try {
    const input = inputSchema.parse({ place, mood });
    return await recommendShops(user.id, input.place, input.mood);
  } catch (error) {
    // 回答の内容は、規約によりログに残さない。原因の種類だけを残す
    console.error(
      "search failed:",
      error instanceof Error ? error.message : "unknown error",
    );
    return { status: "error" };
  }
}
