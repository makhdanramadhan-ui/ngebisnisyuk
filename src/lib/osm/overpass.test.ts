import { describe, expect, it } from "vitest";
import { buildOverpassQuery, loadDemoSnapshot, parseOverpassElements } from "./index";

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
    expect(snapshot!.snapshotName).toBe("polindra-indramayu-1km");
    expect(snapshot!.pois.length).toBeGreaterThan(0);
  });
});
