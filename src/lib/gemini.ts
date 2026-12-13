/**
 * Gemini(Google の LLM)の呼び出し。LLM を使う処理は、このファイルを通す。
 * サーバー側でだけ使う。Places から取得した内容は、ここに渡さない(Google Maps の規約のため)。
 */
import { GoogleGenAI } from "@google/genai";
import { z } from "zod";

/** 応答を待つ上限(ミリ秒)。応答がないときに、画面がずっと待たないようにする。 */
const TIMEOUT_MS = 15_000;

/** 文章を読んで、決まった形(JSON)で答えてもらうときの指定。 */
type GenerateJsonOptions<T> = {
  /** LLM への指示。 */
  instruction: string;
  /** 読んでもらう内容。 */
  input: string;
  /** 答えの形。LLM への指定と、返ってきた値の検査の、両方に使う。 */
  schema: z.ZodType<T>;
};

/**
 * LLM に JSON で答えてもらい、形を検査してから返す。失敗した場合は例外にする。
 */
export async function generateJson<T>({
  instruction,
  input,
  schema,
}: GenerateJsonOptions<T>): Promise<T> {
  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL;
  if (!apiKey || !model) {
    throw new Error("GEMINI_API_KEY or GEMINI_MODEL is not set");
  }

  const client = new GoogleGenAI({ apiKey });
  const interaction = await client.interactions.create(
    {
      model,
      system_instruction: instruction,
      input,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: z.toJSONSchema(schema),
      },
      // 指定しないと、入力と応答が Google に保存されるので、保存しない
      store: false,
      // 読み取りは難しい作業ではないので、考える量を減らして、速く返してもらう
      generation_config: { thinking_level: "low" },
    },
    { timeout: TIMEOUT_MS, maxRetries: 1 },
  );

  // LLM の出力は、指定した形とは限らないので、検査してから使う
  return schema.parse(JSON.parse(interaction.output_text ?? ""));
}
