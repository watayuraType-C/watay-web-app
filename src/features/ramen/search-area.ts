/**
 * 検索の出発地と、車での所要時間の選択肢。画面と Server Action の両方で使う。
 */
import { z } from "zod";

/** 選べる所要時間(分)。 */
export const DRIVE_MINUTES = [10, 20, 30, 45] as const;

/** 画面で、最初に目立たせる所要時間(分)。 */
export const DEFAULT_DRIVE_MINUTES = 20;

/**
 * 検索の出発地。座標は、検索の間だけ使い、保存しない(ログにも出さない)。
 * 画面から送られる値は信用できないので、範囲と文字数を検査する。
 */
export const originSchema = z.object({
  label: z.string().trim().min(1).max(100),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
});

/** 検索の出発地の型。 */
export type Origin = z.infer<typeof originSchema>;

/** 所要時間の検査。選択肢にない値は受け付けない。 */
export const driveMinutesSchema = z.union([
  z.literal(10),
  z.literal(20),
  z.literal(30),
  z.literal(45),
]);

/** 所要時間の型。 */
export type DriveMinutes = z.infer<typeof driveMinutesSchema>;

/** 出発地が現在地のときの、表示用の名前。 */
export const CURRENT_LOCATION_LABEL = "現在地";

/**
 * 出発地を、検索(LLM)に渡す文にする。
 * 現在地は、名前だけでは検索できないので、座標を添える(約100mの精度に丸めて、細かすぎる位置を渡さない)。
 */
export function describeOrigin(origin: Origin): string {
  if (origin.label !== CURRENT_LOCATION_LABEL) return origin.label;
  return `現在地(緯度${origin.latitude.toFixed(3)}、経度${origin.longitude.toFixed(3)}付近)`;
}

/** 四角形の範囲。Places の検索の範囲指定に使う。 */
export type Rectangle = {
  low: { latitude: number; longitude: number };
  high: { latitude: number; longitude: number };
};

/** 車で1分に進む、直線距離の目安(km)。平均時速30kmから、道が曲がる分を引いた値。使って調整する。 */
export const KM_PER_MINUTE = 0.4;

/** 緯度1度あたりの距離(km)。 */
const KM_PER_LATITUDE_DEGREE = 111;

/**
 * 所要時間の範囲を、四角形の小さな区画に分ける。
 * 1回の検索で取れる件数には上限があるので、広い範囲は区画ごとに検索して、取りこぼしを減らす。
 * 四角形は、本当の判定(所要時間)より広めにしてある。
 */
export function searchCells(
  origin: { latitude: number; longitude: number },
  minutes: number,
): Rectangle[] {
  const radiusKm = minutes * KM_PER_MINUTE;
  const dLat = radiusKm / KM_PER_LATITUDE_DEGREE;
  // 経度1度の距離は、緯度が高いほど短い
  const dLng =
    radiusKm /
    (KM_PER_LATITUDE_DEGREE * Math.cos((origin.latitude * Math.PI) / 180));
  const divisions = minutes <= 20 ? 1 : minutes <= 30 ? 2 : 3;

  const cells: Rectangle[] = [];
  for (let row = 0; row < divisions; row++) {
    for (let col = 0; col < divisions; col++) {
      cells.push({
        low: {
          latitude: origin.latitude - dLat + (2 * dLat * row) / divisions,
          longitude: origin.longitude - dLng + (2 * dLng * col) / divisions,
        },
        high: {
          latitude: origin.latitude - dLat + (2 * dLat * (row + 1)) / divisions,
          longitude:
            origin.longitude - dLng + (2 * dLng * (col + 1)) / divisions,
        },
      });
    }
  }
  return cells;
}
