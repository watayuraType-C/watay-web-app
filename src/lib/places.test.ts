/**
 * Places API の呼び出し(places.ts)のテスト。実際の API は呼ばない。
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { getShopName, searchAreas, searchShops } from "./places";

/** `fetch` を、決まった応答を返す偽物に差し替える。 */
function stubFetch(body: unknown, status = 200) {
  const fetchMock = vi.fn<typeof fetch>(
    async () => new Response(JSON.stringify(body), { status }),
  );
  vi.stubGlobal("fetch", fetchMock);
  vi.stubEnv("GOOGLE_MAPS_API_KEY", "test-key");
  return fetchMock;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("searchShops", () => {
  it("必要な項目だけを要求して、候補の形にして返す", async () => {
    const fetchMock = stubFetch({
      places: [
        { id: "p1", displayName: { text: "店A" }, formattedAddress: "住所A" },
      ],
    });

    expect(await searchShops("店A")).toEqual([
      { placeId: "p1", name: "店A", address: "住所A" },
    ]);
    const [, init] = fetchMock.mock.calls[0];
    expect(init?.headers).toMatchObject({
      "X-Goog-FieldMask":
        "places.id,places.displayName,places.formattedAddress",
    });
  });

  it("見つからなければ、空の配列を返す", async () => {
    stubFetch({});
    expect(await searchShops("無い店")).toEqual([]);
  });

  it("API がエラーを返したら、例外にする", async () => {
    stubFetch({}, 403);
    await expect(searchShops("店")).rejects.toThrow("403");
  });
});

describe("getShopName", () => {
  it("店名だけを要求して返す", async () => {
    const fetchMock = stubFetch({ displayName: { text: "店A" } });

    expect(await getShopName("ChIJ_abc-1")).toBe("店A");
    expect(fetchMock.mock.calls[0][1]?.headers).toMatchObject({
      "X-Goog-FieldMask": "displayName",
    });
  });

  it("取得に失敗したら null にする", async () => {
    stubFetch({}, 404);
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await getShopName("p1")).toBeNull();
  });

  it("場所IDの形でない値では、API を呼ばない", async () => {
    const fetchMock = stubFetch({});

    expect(await getShopName("../x?y=1")).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("searchAreas", () => {
  it("座標を要求して、出発地の形にして返す。座標がない場所は除く", async () => {
    const fetchMock = stubFetch({
      places: [
        {
          displayName: { text: "渋谷駅" },
          formattedAddress: "東京都渋谷区",
          location: { latitude: 35.658, longitude: 139.7016 },
        },
        { displayName: { text: "座標なし" } },
      ],
    });

    expect(await searchAreas("渋谷駅")).toEqual([
      {
        name: "渋谷駅",
        address: "東京都渋谷区",
        latitude: 35.658,
        longitude: 139.7016,
      },
    ]);
    expect(fetchMock.mock.calls[0][1]?.headers).toMatchObject({
      "X-Goog-FieldMask":
        "places.displayName,places.formattedAddress,places.location",
    });
  });

  it("API がエラーを返したら、例外にする", async () => {
    stubFetch({}, 500);
    await expect(searchAreas("渋谷駅")).rejects.toThrow("500");
  });
});
