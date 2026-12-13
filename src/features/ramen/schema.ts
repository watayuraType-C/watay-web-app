/**
 * ラーメンの記録の形と、入力値の検査。
 * 画面や LLM から来る値は、正しい形とは限らないので、保存する前にここで確かめる。
 */
import { z } from "zod";

/** ラーメンの種類の一覧。 */
export const RAMEN_TYPES = [
  "味噌",
  "醤油",
  "塩",
  "豚骨",
  "家系",
  "二郎系",
  "つけ麺",
  "油そば",
  "担々麺",
  "その他",
] as const;

/** 1〜5の段階。星や、味の濃さに使う。 */
const levelSchema = z.number().int().min(1).max(5);

/** 好きな点・苦手な点の、短い言葉の一覧。 */
const pointsSchema = z.array(z.string().trim().min(1).max(50)).max(20);

/**
 * 味の特徴。感想で触れられていない項目は、推測で埋めずに null にする。
 */
export const tasteSchema = z.object({
  ramenType: z.enum(RAMEN_TYPES).nullable(),
  richness: levelSchema.nullable(),
  saltiness: levelSchema.nullable(),
  oiliness: levelSchema.nullable(),
  noodleThickness: z.enum(["細", "中", "太"]).nullable(),
  likedPoints: pointsSchema.nullable(),
  dislikedPoints: pointsSchema.nullable(),
});

/** 何も整理できていない状態の味の特徴。 */
export const EMPTY_TASTE: z.infer<typeof tasteSchema> = {
  ramenType: null,
  richness: null,
  saltiness: null,
  oiliness: null,
  noodleThickness: null,
  likedPoints: null,
  dislikedPoints: null,
};

/** 記録のうち、後から直せる項目。 */
export const logUpdateSchema = z.object({
  dishName: z.string().trim().min(1).max(100),
  rating: levelSchema,
  comment: z.string().trim().min(1).max(2000),
  taste: tasteSchema,
});

/** 新しく登録する記録。店は、登録した後は変えられない。 */
export const logCreateSchema = logUpdateSchema.extend({
  // 店名を取得するときに API のURLの一部にするので、場所IDに使われる文字だけを通す
  placeId: z
    .string()
    .max(500)
    .regex(/^[A-Za-z0-9_-]+$/),
});

/** 味の特徴の型。 */
export type Taste = z.infer<typeof tasteSchema>;
/** 修正内容の型。 */
export type LogUpdate = z.infer<typeof logUpdateSchema>;
/** 登録内容の型。 */
export type LogCreate = z.infer<typeof logCreateSchema>;
