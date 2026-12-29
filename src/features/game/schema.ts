/**
 * テーブル(部屋)に集まって遊ぶゲーム(trifecta・RANKITO)で共通の、入力の検査。
 * Server Action と API は、画面を通さずに直接呼べるので、送られた値が正しいとは限らないため。
 */
import { z } from "zod";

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

/**
 * AIに頼む希望の文章の、最大文字数。長すぎる入力で、費用がふくらまないようにする。
 * 画面(クライアント)からも使うので、サーバー専用のライブラリを読み込まない、このファイルに置く。
 */
export const MAX_REQUEST_LENGTH = 1000;
