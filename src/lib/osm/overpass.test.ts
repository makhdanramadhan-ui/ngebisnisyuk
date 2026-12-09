import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  buildOverpassQuery,
  fetchOverpassPois,
  loadDemoSnapshot,
  OVERPASS_ENDPOINTS,
  OverpassError,
  parseOverpassElements,
} from "./index";

const CAFE = { type: "node", id: 7, lat: -6.59, lon: 106.8, tags: { amenity: "cafe" } };

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function hangUntilAborted(init?: RequestInit): Promise<Response> {
  return new Promise((_, reject) => {
    init?.signal?.addEventListener("abort", () =>
      reject(new DOMException("aborted", "AbortError")),
    );
  });
}

describe("fetchOverpassPois mirror fallback", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("moves to the next mirror as soon as one fails", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response("at capacity", { status: 502 }))
      .mockResolvedValueOnce(jsonResponse({ elements: [CAFE] }));
    vi.stubGlobal("fetch", fetchMock);

    const result = await fetchOverpassPois(-6.5978, 106.8053, 2);

    expect(result.endpoint).toBe(OVERPASS_ENDPOINTS[1]);
    expect(result.pois.map((poi) => poi.id)).toEqual(["node/7"]);
  });

  it("hedges a hung mirror and aborts it once another answers", async () => {
    const signals: AbortSignal[] = [];
    const fetchMock = vi.fn((_url: string, init?: RequestInit) => {
      signals.push(init!.signal!);
      return signals.length === 1
        ? hangUntilAborted(init)
        : Promise.resolve(jsonResponse({ elements: [CAFE] }));
    });
    vi.stubGlobal("fetch", fetchMock);

    const pending = fetchOverpassPois(-6.5978, 106.8053, 2);
    await vi.advanceTimersByTimeAsync(4000);
    const result = await pending;

    expect(result.endpoint).toBe(OVERPASS_ENDPOINTS[1]);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(signals[0]?.aborted).toBe(true);
  });

  it("treats an Overpass runtime error remark as a failed mirror", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        jsonResponse({ elements: [], remark: "runtime error: Query timed out" }),
      )
      .mockResolvedValueOnce(jsonResponse({ elements: [CAFE] }));
    vi.stubGlobal("fetch", fetchMock);

    const result = await fetchOverpassPois(-6.5978, 106.8053, 2);

    expect(result.endpoint).toBe(OVERPASS_ENDPOINTS[1]);
  });

  it("rejects with every mirror error when all mirrors fail", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("<html>", { status: 504 })));

    const error = await fetchOverpassPois(-6.5978, 106.8053, 2).catch((err: unknown) => err);

    expect(error).toBeInstanceOf(OverpassError);
    expect((error as OverpassError).errors).toHaveLength(OVERPASS_ENDPOINTS.length);
  });
});

describe("overpass helpers", () => {
  it("builds combined query with out center", () => {
    const query = buildOverpassQuery(-6.4086, 108.282, 1);
    expect(query).toContain("around:1000,-6.4086,108.282");
    expect(query).toContain("out center;");
  });

  it("parses node and way center coordinates", () => {
    const pois = parseOverpassElements([
      {
        type: "node",
        id: 1,
        lat: -6.4,
        lon: 108.2,
        tags: { amenity: "cafe", name: "Kopi A" },
      },
      {
        type: "way",
        id: 2,
        center: { lat: -6.41, lon: 108.21 },
        tags: { amenity: "restaurant", name: "Resto B" },
      },
      {
        type: "way",
        id: 3,
        tags: { amenity: "school" },
      },
    ]);

    expect(pois).toHaveLength(2);
    expect(pois[0]).toEqual({
      id: "node/1",
      name: "Kopi A",
      lat: -6.4,
      lng: 108.2,
      tags: { amenity: "cafe", name: "Kopi A" },
    });
    expect(pois[1]?.id).toBe("way/2");
    expect(pois[1]?.lat).toBe(-6.41);
  });

  it("loads real Polindra snapshot for nearby coordinates", () => {
    const snapshot = loadDemoSnapshot(-6.4086, 108.282, 1);
    expect(snapshot).not.toBeNull();
    expect(snapshot!.snapshotName).toBe("polindra-indramayu-3km");
    expect(snapshot!.pois.length).toBeGreaterThan(0);
  });
});
