/**
 * Gemini(Google の LLM)の呼び出し。LLM を使う処理は、このファイルを通す。
 * サーバー側でだけ使う。Places から取得した内容は、ここに渡さない(Google Maps の規約のため)。
 */
import { GoogleGenAI } from "@google/genai";
import { z } from "zod";

/** 応答を待つ上限(ミリ秒)。応答がないときに、画面がずっと待たないようにする。 */
const TIMEOUT_MS = 15_000;

/** Web検索つきの応答を待つ上限(ミリ秒)。検索を何度か行うので、長めにする。 */
const SEARCH_TIMEOUT_MS = 60_000;

/** APIキーとモデル名を読み込んで、呼び出しの準備をする。 */
function createClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL;
  if (!apiKey || !model) {
    throw new Error("GEMINI_API_KEY or GEMINI_MODEL is not set");
  }
  return { client: new GoogleGenAI({ apiKey }), model };
}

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
  const { client, model } = createClient();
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

/** Web検索つきの回答。 */
export type GroundedAnswer = {
  /** 回答の文章。規約により、書き換えずに表示する。 */
  text: string;
  /** 回答の参照元。 */
  sources: { title: string; url: string }[];
  /** Google の検索候補(HTML)。規約により、回答と一緒に表示する。 */
  suggestions: string[];
};

/** 応答のうち、使う部分。 */
type GroundedStep = {
  type: string;
  content?: {
    type: string;
    text?: string;
    annotations?: { type: string; title?: string; url?: string }[];
  }[];
  result?: { search_suggestions?: string }[];
};

/**
 * 応答から、回答、参照元、検索候補を取り出す。
 * どれかが欠けていると、規約どおりに表示できないので、例外にする。
 */
export function parseGroundedSteps(steps: GroundedStep[]): GroundedAnswer {
  const blocks = steps
    .filter((step) => step.type === "model_output")
    .flatMap((step) => step.content ?? [])
    .filter((block) => block.type === "text");
  const text = blocks.map((block) => block.text ?? "").join("");

  // 同じ参照元が何度も出るので、URLでまとめる
  const sources = new Map<string, string>();
  for (const annotation of blocks.flatMap((b) => b.annotations ?? [])) {
    const { type, url, title } = annotation;
    if (type === "url_citation" && url?.startsWith("https://")) {
      sources.set(url, title || url);
    }
  }

  const suggestions = steps
    .filter((step) => step.type === "google_search_result")
    .flatMap((step) => step.result ?? [])
    .flatMap((item) => item.search_suggestions ?? []);

  if (!text || sources.size === 0 || suggestions.length === 0) {
    throw new Error("grounded answer is incomplete");
  }
  return {
    text,
    sources: [...sources].map(([url, title]) => ({ url, title })),
    suggestions,
  };
}

/**
 * Google 検索を使って回答してもらう。失敗した場合は例外にする。
 * 回答は、保存せず、別の呼び出しの材料にもしない(Gemini API の利用規約のため)。
 */
export async function generateWithSearch({
  instruction,
  input,
}: {
  instruction: string;
  input: string;
}): Promise<GroundedAnswer> {
  const { client, model } = createClient();
  const interaction = await client.interactions.create(
    {
      model,
      system_instruction: instruction,
      input,
      tools: [{ type: "google_search" }],
      store: false,
      // 考える量を抑えて、待ち時間と検索の回数を減らす
      generation_config: { thinking_level: "low" },
    },
    // 検索は回数に応じて料金がかかるので、自動ではやり直さない
    { timeout: SEARCH_TIMEOUT_MS, maxRetries: 0 },
  );
  return parseGroundedSteps(interaction.steps as GroundedStep[]);
}
