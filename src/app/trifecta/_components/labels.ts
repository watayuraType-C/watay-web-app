/**
 * 的中の種類などの、画面に表示する名前。
 */
import type { HitType } from "@/features/trifecta/scoring";
import type { ResultKind } from "@/features/trifecta/state";

/** 的中の種類の、表示名。 */
export const HIT_LABEL: Record<HitType, string> = {
  SANRENTAN: "サンレンタン",
  SANRENPUKU: "サンレンプク",
  NIRENTAN: "ニレンタン",
  PUKUPUKU: "プクプク",
  TAN: "タン",
  NONE: "はずれ",
};

/** 採点されなかった人の、表示名。 */
export const KIND_LABEL: Record<Exclude<ResultKind, "SCORED">, string> = {
  OWNER: "出題者",
  UNANSWERED: "未回答",
  ABSENT: "不参加",
};
