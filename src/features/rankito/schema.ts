/**
 * RANKITO で、画面から送られた値の検査。
 * Server Action と API は、画面を通さずに直接呼べるので、送られた値が正しいとは限らないため。
 */
import { z } from "zod";
import { idSchema } from "@/features/game/schema";
import { DEFAULT_THEME, THEME_IDS } from "@/features/rankito/themes";

/** 1テーブルの、最大人数。多いと、並べる画面が長くなるため、少なめにしている。 */
export const MAX_MEMBERS = 10;

/** 1回のゲームに必要な、最少人数。1人では、並べられないため。 */
export const MIN_PLAYERS = 2;

/** お題の最大文字数。 */
export const MAX_TOPIC_LENGTH = 100;

/** 両端の意味の最大文字数。 */
export const MAX_LABEL_LENGTH = 30;

/** たとえの最大文字数。 */
export const MAX_HINT_LENGTH = 50;

/** 両端の意味の検査。`name` は、メッセージに出す項目の名前。 */
const labelSchema = (name: string) =>
  z
    .string()
    .trim()
    .min(1, `${name}の意味を入力してください`)
    .max(MAX_LABEL_LENGTH, `${name}の意味は${MAX_LABEL_LENGTH}文字までです`);

/** 重複のない、ユーザーIDの一覧。 */
const uniqueIds = z
  .array(idSchema)
  .refine((ids) => new Set(ids).size === ids.length, "同じ人が2回入っています");

/** 出題の内容。お題、両端の意味、今回遊ぶ人、カラーモード。 */
export const startRoundSchema = z.object({
  topic: z
    .string()
    .trim()
    .min(1, "お題を入力してください")
    .max(MAX_TOPIC_LENGTH, `お題は${MAX_TOPIC_LENGTH}文字までです`),
  lowLabel: labelSchema("1"),
  highLabel: labelSchema("100"),
  playerIds: uniqueIds
    .min(MIN_PLAYERS, `今回遊ぶ人を、${MIN_PLAYERS}人以上選んでください`)
    .max(MAX_MEMBERS, `遊べるのは、${MAX_MEMBERS}人までです`),
  theme: z
    .enum(THEME_IDS, "カラーモードが正しくありません")
    .default(DEFAULT_THEME),
});

/** 出題の内容。 */
export type StartRoundInput = z.input<typeof startRoundSchema>;

/** 数字のたとえ。 */
export const hintSchema = z
  .string()
  .trim()
  .min(1, "たとえを入力してください")
  .max(MAX_HINT_LENGTH, `たとえは${MAX_HINT_LENGTH}文字までです`);

/** カードの並び(ユーザーID。小さい側が先頭)。参加者と一致するかは、DBを読んで確かめる。 */
export const orderSchema = uniqueIds.min(MIN_PLAYERS).max(MAX_MEMBERS);

/** めくった枚数。 */
export const revealedCountSchema = z.number().int().min(0).max(MAX_MEMBERS);
