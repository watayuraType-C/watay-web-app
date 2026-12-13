/**
 * Google Places API(店の情報を調べるサービス)の呼び出し。サーバー側でだけ使う。
 * ここで取得した内容(店名・住所)は、規約により、DBに保存せず、LLM にも渡さない。
 */

/** 店の候補。保存してよいのは `placeId` だけ。 */
export type Shop = {
  placeId: string;
  name: string;
  address: string;
};

/** 文章で店を検索する API のURL。 */
const TEXT_SEARCH_URL = "https://places.googleapis.com/v1/places:searchText";

/** 返してもらう項目。増やすと料金の区分が上がることがあるので、必要なものだけにする。 */
const FIELD_MASK = "places.id,places.displayName,places.formattedAddress";

/** 画面に出す候補の数。 */
const MAX_CANDIDATES = 5;

/** API の応答のうち、使う部分。 */
type TextSearchResponse = {
  places?: {
    id: string;
    displayName?: { text?: string };
    formattedAddress?: string;
  }[];
};

/** 場所IDから店の情報を取得する API のURL。 */
const DETAILS_URL = "https://places.googleapis.com/v1/places/";

/** APIキーを返す。設定漏れは、原因がわかるメッセージで止める。 */
function requireApiKey(): string {
  const apiKey = process.env.GOOGLE_MAPS_API_KEY;
  if (!apiKey) {
    throw new Error("GOOGLE_MAPS_API_KEY is not set");
  }
  return apiKey;
}

/**
 * 保存した場所IDから、店名を返す。取得できない場合は null(一覧のほかの表示は続ける)。
 */
export async function getShopName(placeId: string): Promise<string | null> {
  // 保存された値をURLの一部にするので、別の宛先にならないように確かめる
  if (!/^[A-Za-z0-9_-]+$/.test(placeId)) return null;
  try {
    const response = await fetch(`${DETAILS_URL}${placeId}?languageCode=ja`, {
      headers: {
        "X-Goog-Api-Key": requireApiKey(),
        // 料金を抑えるために、店名だけを要求する
        "X-Goog-FieldMask": "displayName",
      },
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) {
      throw new Error(`Places API error: ${response.status}`);
    }
    const data = (await response.json()) as { displayName?: { text?: string } };
    return data.displayName?.text ?? null;
  } catch (error) {
    console.error(error);
    return null;
  }
}

/**
 * 店名や地名の入力から、店の候補を返す。見つからなければ空の配列。
 */
export async function searchShops(query: string): Promise<Shop[]> {
  const apiKey = requireApiKey();

  const response = await fetch(TEXT_SEARCH_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      // キーをURLに入れると、ログに残りやすいので、ヘッダーで送る
      "X-Goog-Api-Key": apiKey,
      "X-Goog-FieldMask": FIELD_MASK,
    },
    body: JSON.stringify({
      textQuery: query,
      languageCode: "ja",
      regionCode: "JP",
      pageSize: MAX_CANDIDATES,
    }),
    // 応答がないときに、画面がずっと待たないようにする
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) {
    throw new Error(`Places API error: ${response.status}`);
  }

  const data = (await response.json()) as TextSearchResponse;
  return (data.places ?? []).map((place) => ({
    placeId: place.id,
    name: place.displayName?.text ?? "(店名なし)",
    address: place.formattedAddress ?? "",
  }));
}
