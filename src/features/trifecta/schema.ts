/**
 * trifecta で、画面から送られた値の検査。
 * Server Action と API は、画面を通さずに直接呼べるので、送られた値が正しいとは限らないため。
 */
import { z } from "zod";
import { OPTION_COUNT } from "./scoring";
import { DEFAULT_THEME, THEME_IDS } from "./themes";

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

/**
 * AIに頼む希望の文章の、最大文字数。長すぎる入力で、費用がふくらまないようにする。
 * 画面(クライアント)からも使うので、サーバー専用のライブラリを読み込まない、このファイルに置く。
 */
export const MAX_REQUEST_LENGTH = 1000;

/** 質問の最大文字数。長い文章の質問も出せるようにしている。 */
export const MAX_QUESTION_LENGTH = 300;

/** 選択肢1つの最大文字数。文章の選択肢も出せるようにしている。 */
export const MAX_OPTION_LENGTH = 300;

/** 出題の内容。質問、選択肢7個(空欄・重複なし)、オーナー。 */
export const startRoundSchema = z.object({
  question: z
    .string()
    .trim()
    .min(1, "質問を入力してください")
    .max(MAX_QUESTION_LENGTH, `質問は${MAX_QUESTION_LENGTH}文字までです`),
  options: z
    .array(
      z
        .string()
        .trim()
        .min(1, "空欄の選択肢があります")
        .max(MAX_OPTION_LENGTH, `選択肢は${MAX_OPTION_LENGTH}文字までです`),
    )
    .length(OPTION_COUNT, `選択肢は${OPTION_COUNT}個です`)
    .refine(
      (options) => new Set(options.map(comparable)).size === options.length,
      "同じ選択肢があります",
    ),
  // 未選択のときに、画面にそのまま出る文なので、日本語にしている
  ownerUserId: z.string().min(1, "オーナーを選んでください").max(100),
  // カラーモード。定義された種類だけを通す。省略されたら、既定のモード
  theme: z
    .enum(THEME_IDS, "カラーモードが正しくありません")
    .default(DEFAULT_THEME),
});

/** 出題の内容(検査済み)。 */
export type StartRoundInput = z.input<typeof startRoundSchema>;

/**
 * 回答。7つの選択肢(0〜6)を、1回ずつ、1位〜7位の順に並べたもの(並べ替え)。
 * 採点に使うのは先頭の3つだが、画面で並べた7つ全部を保存する。
 */
export const picksSchema = z
  .array(
    z
      .number()
      .int()
      .min(0)
      .max(OPTION_COUNT - 1),
  )
  .length(OPTION_COUNT, `${OPTION_COUNT}つすべてを、並べてください`)
  .refine(
    (order) => new Set(order).size === OPTION_COUNT,
    "同じ選択肢を、2回並べられません",
  );
