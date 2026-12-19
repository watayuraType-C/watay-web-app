/**
 * 検索の候補になるラーメン店を、出発地から車で行ける範囲で集める。
 * 距離や所要時間は LLM に計算させず、地図の API で求める(LLM は、地図上の距離を正しく計算できないため)。
 */
import { searchRamenShopsIn, type RamenShop } from "@/lib/places";
import { getDriveSeconds } from "@/lib/routes";
import { searchCells, type DriveMinutes, type Origin } from "./search-area";

/** LLM に渡す候補の数の上限。 */
export const MAX_CANDIDATES = 60;

/** 提案の候補。座標は、所要時間を求めたら不要なので持たない。 */
export type Candidate = {
  placeId: string;
  name: string;
  primaryType: string | null;
  /** 車での所要時間(分。切り上げ)。 */
  driveMinutes: number;
};

/**
 * 同じ店を1つにまとめ、所要時間が範囲内の店だけを、近い順に残す。
 * 範囲を区画に分けて検索すると、境目の店が重複するので、`placeId` でまとめる。
 */
export function selectCandidates(
  shops: RamenShop[],
  seconds: (number | null)[],
  minutes: DriveMinutes,
): Candidate[] {
  const limit = minutes * 60;
  const seen = new Set<string>();
  const candidates: Candidate[] = [];
  shops.forEach((shop, index) => {
    const driveSeconds = seconds[index];
    if (driveSeconds === null || driveSeconds === undefined) return;
    if (driveSeconds > limit || seen.has(shop.placeId)) return;
    seen.add(shop.placeId);
    candidates.push({
      placeId: shop.placeId,
      name: shop.name,
      primaryType: shop.primaryType,
      driveMinutes: Math.max(1, Math.ceil(driveSeconds / 60)),
    });
  });
  return candidates
    .sort((a, b) => a.driveMinutes - b.driveMinutes)
    .slice(0, MAX_CANDIDATES);
}

/**
 * 出発地から、車で指定の時間以内に行けるラーメン店を、近い順に返す。
 */
export async function findCandidates(
  origin: Origin,
  minutes: DriveMinutes,
): Promise<Candidate[]> {
  const found = (
    await Promise.all(searchCells(origin, minutes).map(searchRamenShopsIn))
  ).flat();

  // 重複を先に除いて、所要時間を求める数(料金)を減らす
  const unique = [
    ...new Map(found.map((shop) => [shop.placeId, shop])).values(),
  ];
  const seconds = await getDriveSeconds(origin, unique);
  return selectCandidates(unique, seconds, minutes);
}
