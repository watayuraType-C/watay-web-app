/**
 * Routes API の呼び出し(routes.ts)のテスト。実際の API は呼ばない。
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { getDriveSeconds } from "./routes";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

/** `fetch` を、決まった応答を返す偽物に差し替える。 */
function stubFetch(body: unknown, status = 200) {
  const fetchMock = vi.fn<typeof fetch>(
    async () => new Response(JSON.stringify(body), { status }),
  );
  vi.stubGlobal("fetch", fetchMock);
  vi.stubEnv("GOOGLE_MAPS_API_KEY", "test-key");
  return fetchMock;
}

const origin = { latitude: 35.6, longitude: 139.7 };

describe("getDriveSeconds", () => {
  it("行き先と同じ順番で、秒数を返す。道がない場所は null", async () => {
    stubFetch([
      { destinationIndex: 1, duration: "600s", condition: "ROUTE_EXISTS" },
      { destinationIndex: 0, duration: "125s", condition: "ROUTE_EXISTS" },
      { destinationIndex: 2, condition: "ROUTE_NOT_FOUND" },
    ]);

    expect(await getDriveSeconds(origin, [origin, origin, origin])).toEqual([
      125,
      600,
      null,
    ]);
  });

  it("所要時間の項目だけを要求する", async () => {
    const fetchMock = stubFetch([]);
    await getDriveSeconds(origin, [origin]);
    expect(fetchMock.mock.calls[0][1]?.headers).toMatchObject({
      "X-Goog-FieldMask": "destinationIndex,duration,condition",
    });
  });

  it("座標以外の項目(店名など)は、API に送らない", async () => {
    const fetchMock = stubFetch([]);
    await getDriveSeconds({ ...origin, label: "現在地" } as typeof origin, [
      { ...origin, placeId: "p1", name: "店" } as typeof origin,
    ]);

    const body = JSON.parse(String(fetchMock.mock.calls[0][1]?.body));
    expect(body.origins[0].waypoint.location.latLng).toEqual(origin);
    expect(body.destinations[0].waypoint.location.latLng).toEqual(origin);
  });

  it("行き先が多いときは、分けて送る", async () => {
    const fetchMock = stubFetch([]);
    await getDriveSeconds(origin, Array(501).fill(origin));
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("API がエラーを返したら、例外にする", async () => {
    stubFetch({}, 403);
    await expect(getDriveSeconds(origin, [origin])).rejects.toThrow("403");
  });
});
