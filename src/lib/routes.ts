/**
 * Google Routes API(道のりと所要時間を調べるサービス)の呼び出し。サーバー側でだけ使う。
 * ここで取得した所要時間は、DBに保存しない。
 */

/** 複数の行き先への所要時間を、まとめて求める API のURL。 */
const ROUTE_MATRIX_URL =
  "https://routes.googleapis.com/distanceMatrix/v2:computeRouteMatrix";

/** 1回に送れる行き先の数。出発地が1つなら、625組まで送れる(余裕を持たせて減らす)。 */
const MAX_DESTINATIONS = 500;

/** 座標。 */
export type LatLng = { latitude: number; longitude: number };

/**
 * 座標だけを取り出す。API は、知らない項目(店名など)が混ざると、エラーにするため。
 */
function toLatLng({ latitude, longitude }: LatLng): LatLng {
  return { latitude, longitude };
}

/** API の応答の1要素。`duration` は、「123s」のような秒数の文字列。 */
type MatrixElement = {
  destinationIndex?: number;
  duration?: string;
  condition?: string;
};

/**
 * 出発地から各行き先まで、車で何秒かかるかを返す(渋滞は考えない)。
 * 返す配列は、行き先と同じ順番。道がつながらない場所は null。
 */
export async function getDriveSeconds(
  origin: LatLng,
  destinations: LatLng[],
): Promise<(number | null)[]> {
  const apiKey = process.env.GOOGLE_MAPS_API_KEY;
  if (!apiKey) {
    throw new Error("GOOGLE_MAPS_API_KEY is not set");
  }

  const seconds: (number | null)[] = [];
  for (let i = 0; i < destinations.length; i += MAX_DESTINATIONS) {
    const batch = destinations.slice(i, i + MAX_DESTINATIONS);
    const response = await fetch(ROUTE_MATRIX_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": apiKey,
        // 料金を抑えるために、所要時間に必要な項目だけを要求する
        "X-Goog-FieldMask": "destinationIndex,duration,condition",
      },
      body: JSON.stringify({
        origins: [{ waypoint: { location: { latLng: toLatLng(origin) } } }],
        destinations: batch.map((latLng) => ({
          waypoint: { location: { latLng: toLatLng(latLng) } },
        })),
        travelMode: "DRIVE",
      }),
      signal: AbortSignal.timeout(20_000),
    });
    if (!response.ok) {
      throw new Error(`Routes API error: ${response.status}`);
    }

    const elements = (await response.json()) as MatrixElement[];
    const batchSeconds: (number | null)[] = batch.map(() => null);
    for (const element of elements) {
      const index = element.destinationIndex;
      if (
        index === undefined ||
        element.condition !== "ROUTE_EXISTS" ||
        !element.duration
      ) {
        continue;
      }
      batchSeconds[index] = Number.parseInt(element.duration, 10);
    }
    seconds.push(...batchSeconds);
  }
  return seconds;
}
