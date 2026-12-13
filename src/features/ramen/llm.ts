/**
 * ラーメンの記録で、LLM にさせる仕事。文章の読み取りと、感想の整理だけを任せる。
 * LLM に渡すのは、ユーザー自身が入力した文だけ。DBの書き込みはさせない。
 */
import { z } from "zod";
import { generateJson } from "@/lib/gemini";
import { EMPTY_TASTE, tasteSchema, type Taste } from "./schema";

/** 最初の1文から読み取る項目。書かれていない項目は null。 */
const firstInputSchema = z.object({
  shopQuery: z.string().nullable(),
  dishName: z.string().nullable(),
  rating: z.number().int().min(1).max(5).nullable(),
  comment: z.string().nullable(),
});

/** 読み取った結果。`values` には、読み取れた項目だけが入る。 */
export type FirstInput = {
  /** 店を検索するための言葉。 */
  shopQuery: string;
  values: { dishName?: string; rating?: number; comment?: string };
};

/** 店の検索語の、文字数の上限。 */
const MAX_QUERY = 100;

/**
 * 最初に入力された文から、店の検索語と、分かる項目を読み取る。
 * 読み取りに失敗した場合は、入力した文をそのまま検索語にする(残りは1つずつ聞く)。
 */
export async function readFirstInput(text: string): Promise<FirstInput> {
  const fallback = { shopQuery: text.slice(0, MAX_QUERY), values: {} };
  try {
    const result = await generateJson({
      instruction: [
        "ラーメンの記録をつけるために、ユーザーが「どこのお店で食べたか」に答えた文です。",
        "次の項目を抜き出してください。文に書かれていない項目は、推測せずに null にします。",
        "shopQuery: 店名と地名(地図で検索する言葉)",
        "dishName: 食べた料理名",
        "rating: 星の数(1〜5)。星や点数がはっきり書かれている場合だけ",
        "comment: 味などの感想",
        "dishName と comment は、言い換えや要約をせず、文の一部をそのまま抜き出します。",
      ].join("\n"),
      input: text,
      schema: firstInputSchema,
    });

    const values: FirstInput["values"] = {};
    // 感想は原文を残す決まりなので、LLM が言い換えた場合は使わず、改めて聞く
    const quoted = (value: string | null) =>
      value?.trim() && text.includes(value.trim()) ? value.trim() : undefined;
    const dishName = quoted(result.dishName);
    const comment = quoted(result.comment);
    if (dishName && dishName.length <= 100) values.dishName = dishName;
    if (result.rating !== null) values.rating = result.rating;
    if (comment) values.comment = comment;

    return {
      shopQuery:
        result.shopQuery?.trim().slice(0, MAX_QUERY) || fallback.shopQuery,
      values,
    };
  } catch (error) {
    console.error(error);
    return fallback;
  }
}

/**
 * 料理名と感想から、味の特徴を整理する。失敗した場合は、すべて null にする(登録は続けられる)。
 */
export async function extractTaste(
  dishName: string,
  comment: string,
): Promise<Taste> {
  try {
    return await generateJson({
      instruction: [
        "ラーメンの料理名と感想から、味の特徴を整理してください。",
        "料理名と感想に書かれていない項目は、推測で埋めずに null にします。",
        "ramenType: 種類 / richness: 濃さ / saltiness: 塩味 / oiliness: 油(いずれも1が弱く、5が強い)",
        "noodleThickness: 麺の太さ",
        "likedPoints: 好きな点 / dislikedPoints: 苦手な点(短い言葉。無ければ null)",
      ].join("\n"),
      input: `料理名: ${dishName}\n感想: ${comment}`,
      schema: tasteSchema,
    });
  } catch (error) {
    console.error(error);
    return EMPTY_TASTE;
  }
}
