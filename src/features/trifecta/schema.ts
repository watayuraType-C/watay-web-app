/**
 * trifecta で、画面から送られた値の検査。
 * Server Action と API は、画面を通さずに直接呼べるので、送られた値が正しいとは限らないため。
 */
import { z } from "zod";
import { OPTION_COUNT } from "./scoring";

/** 1テーブルの、最大人数。 */
export const MAX_MEMBERS = 30;

/**
 * テーブル名を正規化する。前後の空白を除き、全角・半角のゆれ(NFKC。例: `ＡＢＣ` と `ABC`)をそろえる。
 * 同名のテーブルは同じテーブルなので、見た目が同じ名前が、別のテーブルにならないようにするため。
 */
export function normalizeTableName(name: string): string {
  return name.normalize("NFKC").trim();
}

/** テーブル名(正規化したあと、1〜30文字)。 */
export const tableNameSchema = z
  .string()
  .transform(normalizeTableName)
  .pipe(
    z
      .string()
      .min(1, "テーブル名を入力してください")
      .max(30, "テーブル名は30文字までです"),
  );

/** テーブルやユーザーなどのID。空文字や極端に長い値を、DBに渡さない。 */
export const idSchema = z.string().min(1).max(100);

/** 選択肢の重複を調べるときの、同じ文字とみなす形(前後の空白と、全角・半角のゆれを無視する)。 */
function comparable(text: string): string {
  return text.normalize("NFKC").trim();
}

/** 出題の内容。質問、選択肢7個(空欄・重複なし)、オーナー。 */
export const startRoundSchema = z.object({
  question: z
    .string()
    .trim()
    .min(1, "質問を入力してください")
    .max(100, "質問は100文字までです"),
  options: z
    .array(
      z
        .string()
        .trim()
        .min(1, "空欄の選択肢があります")
        // 文章の選択肢もあるため、長めにしている
        .max(200, "選択肢は200文字までです"),
    )
    .length(OPTION_COUNT, `選択肢は${OPTION_COUNT}個です`)
    .refine(
      (options) => new Set(options.map(comparable)).size === options.length,
      "同じ選択肢があります",
    ),
  ownerUserId: idSchema,
});

/** 出題の内容(検査済み)。 */
export type StartRoundInput = z.infer<typeof startRoundSchema>;

/** 回答。0〜6の整数が3つ(1位・2位・3位の順)で、重複なし。 */
export const picksSchema = z
  .tuple([
    z
      .number()
      .int()
      .min(0)
      .max(OPTION_COUNT - 1),
    z
      .number()
      .int()
      .min(0)
      .max(OPTION_COUNT - 1),
    z
      .number()
      .int()
      .min(0)
      .max(OPTION_COUNT - 1),
  ])
  .refine((picks) => new Set(picks).size === 3, "同じ選択肢を、2回選べません");
