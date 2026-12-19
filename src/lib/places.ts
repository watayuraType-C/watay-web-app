/**
 * Google Places API(店の情報を調べるサービス)の呼び出し。サーバー側でだけ使う。
 * ここで取得した内容(店名・住所・座標)は、規約により、DBに保存しない。
 * LLM に渡してよいのは、検索の候補にする店名など、検索の間だけ使うものに限る(`docs/ramen-concierge/search-nearby.md`)。
 */

import type { Rectangle } from "@/features/ramen/search-area";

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

/** 検索の出発地にできる場所(駅・地名など)。座標は、検索の間だけ使い、保存しない。 */
export type Area = {
  name: string;
  address: string;
  latitude: number;
  longitude: number;
};

/** 出発地の候補を取るときに、返してもらう項目。座標が要るので、`places.location` を足す。 */
const AREA_FIELD_MASK =
  "places.displayName,places.formattedAddress,places.location";

/**
 * 駅名・地名の入力から、検索の出発地の候補を返す。座標がない場所は除く。
 * `searchShops` と分けているのは、登録の画面の料金や項目を、増やさないため。
 */
export async function searchAreas(query: string): Promise<Area[]> {
  const response = await fetch(TEXT_SEARCH_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": requireApiKey(),
      "X-Goog-FieldMask": AREA_FIELD_MASK,
    },
    body: JSON.stringify({
      textQuery: query,
      languageCode: "ja",
      regionCode: "JP",
      pageSize: MAX_CANDIDATES,
    }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) {
    throw new Error(`Places API error: ${response.status}`);
  }

  const data = (await response.json()) as {
    places?: {
      displayName?: { text?: string };
      formattedAddress?: string;
      location?: { latitude?: number; longitude?: number };
    }[];
  };
  return (data.places ?? []).flatMap((place) => {
    const { latitude, longitude } = place.location ?? {};
    if (latitude === undefined || longitude === undefined) return [];
    return [
      {
        name: place.displayName?.text ?? "(名前なし)",
        address: place.formattedAddress ?? "",
        latitude,
        longitude,
      },
    ];
  });
}

/** 検索で見つけたラーメン店の候補。保存してよいのは `placeId` だけ。 */
export type RamenShop = {
  placeId: string;
  name: string;
  latitude: number;
  longitude: number;
  /** 店の種類(例: `ramen_restaurant`)。 */
  primaryType: string | null;
};

/** 候補を探すときの検索語。 */
const RAMEN_QUERY = "ラーメン";

/** 1つの範囲で、続きのページを取る回数の上限(料金と待ち時間のため)。 */
const MAX_PAGES = 3;

/** 候補の取得で、返してもらう項目。料金の区分が上がらないように、必要なものだけにする。 */
const SHOP_FIELD_MASK =
  "places.id,places.displayName,places.location,places.primaryType,nextPageToken";

/**
 * 四角形の範囲の中の、ラーメン店を探す。続きのページがあれば、上限まで取る。
 * 1回の検索で返る件数は最大20件なので、ページ送りで増やす。
 */
export async function searchRamenShopsIn(
  rectangle: Rectangle,
): Promise<RamenShop[]> {
  const shops: RamenShop[] = [];
  let pageToken: string | undefined;

  for (let page = 0; page < MAX_PAGES; page++) {
    const response = await fetch(TEXT_SEARCH_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": requireApiKey(),
        "X-Goog-FieldMask": SHOP_FIELD_MASK,
      },
      body: JSON.stringify({
        textQuery: RAMEN_QUERY,
        languageCode: "ja",
        regionCode: "JP",
        pageSize: 20,
        locationRestriction: { rectangle },
        ...(pageToken ? { pageToken } : {}),
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) {
      throw new Error(`Places API error: ${response.status}`);
    }

    const data = (await response.json()) as {
      places?: {
        id: string;
        displayName?: { text?: string };
        location?: { latitude?: number; longitude?: number };
        primaryType?: string;
      }[];
      nextPageToken?: string;
    };
    for (const place of data.places ?? []) {
      const { latitude, longitude } = place.location ?? {};
      if (latitude === undefined || longitude === undefined) continue;
      shops.push({
        placeId: place.id,
        name: place.displayName?.text ?? "(店名なし)",
        latitude,
        longitude,
        primaryType: place.primaryType ?? null,
      });
    }

    pageToken = data.nextPageToken;
    if (!pageToken) break;
  }
  return shops;
}
