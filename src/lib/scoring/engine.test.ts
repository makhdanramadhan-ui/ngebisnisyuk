import { describe, expect, it } from "vitest";
import {
  distanceFactor,
  haversineDistanceKm,
  loadCalibration,
  scoreLocation,
  type LatLng,
  type RawPoi,
} from "./index";

const ORIGIN: LatLng = { lat: -6.4086, lng: 108.282 };

function pointNorthByKm(origin: LatLng, km: number): LatLng {
  const deltaLat = (km / 6371) * (180 / Math.PI);
  return { lat: origin.lat + deltaLat, lng: origin.lng };
}

describe("geo helpers", () => {
  it("computes haversine distance accurately", () => {
    const target = pointNorthByKm(ORIGIN, 0.5);
    expect(haversineDistanceKm(ORIGIN, target)).toBeCloseTo(0.5, 5);
  });

  it("computes linear distance factor clamped at 0", () => {
    expect(distanceFactor(0.3, 1)).toBeCloseTo(0.7, 6);
    expect(distanceFactor(1.0, 1)).toBe(0);
    expect(distanceFactor(1.4, 1)).toBe(0);
  });
});

describe("scoreLocation", () => {
  it("matches section 4.10 worked example for Fotokopi / ATK (score 69)", () => {
    const pois: RawPoi[] = [
      {
        id: "kampus-1",
        name: "Kampus",
        ...pointNorthByKm(ORIGIN, 0.3),
        tags: { amenity: "university" },
      },
      {
        id: "sekolah-a",
        name: "Sekolah A",
        ...pointNorthByKm(ORIGIN, 0.5),
        tags: { amenity: "school" },
      },
      {
        id: "sekolah-b",
        name: "Sekolah B",
        ...pointNorthByKm(ORIGIN, 0.8),
        tags: { amenity: "school" },
      },
      {
        id: "kantor-1",
        name: "Kantor",
        ...pointNorthByKm(ORIGIN, 0.6),
        tags: { office: "company" },
      },
      {
        id: "fc-1",
        name: "Fotokopi 1",
        ...pointNorthByKm(ORIGIN, 0.4),
        tags: { shop: "copyshop" },
      },
      {
        id: "fc-2",
        name: "Fotokopi 2",
        ...pointNorthByKm(ORIGIN, 0.7),
        tags: { shop: "stationery" },
      },
    ];

    const result = scoreLocation({
      point: ORIGIN,
      radiusKm: 1,
      pois,
      calibration: { fotokopi: 1.2 },
    });

    const fotokopi = result.categories.find((c) => c.category === "fotokopi");
    expect(fotokopi).toBeDefined();
    expect(fotokopi!.demand).toBeCloseTo(5.0, 4);
    expect(fotokopi!.supply).toBeCloseTo(0.9, 4);
    expect(fotokopi!.ratio).toBeCloseTo(2.6316, 2);
    expect(fotokopi!.score).toBe(69);
    expect(fotokopi!.label).toBe("Berpeluang");
    expect(fotokopi!.competitorCount).toBe(2);
  });

  it("handles zero competitors without division by zero", () => {
    const pois: RawPoi[] = [
      {
        id: "kampus-1",
        name: "Kampus",
        ...pointNorthByKm(ORIGIN, 0.2),
        tags: { amenity: "university" },
      },
    ];

    const result = scoreLocation({
      point: ORIGIN,
      radiusKm: 1,
      pois,
      calibration: { kafe: 1.5 },
    });

    const kafe = result.categories.find((c) => c.category === "kafe")!;
    expect(kafe.supply).toBe(0);
    expect(kafe.demand).toBeCloseTo(2.4, 4);
    expect(kafe.ratio).toBeCloseTo(2.4, 4);
    expect(kafe.score).toBe(Math.round((100 * 2.4) / (2.4 + 1.5)));
  });

  it("excludes points outside the radius", () => {
    const pois: RawPoi[] = [
      {
        id: "outside-campus",
        name: "Kampus Jauh",
        ...pointNorthByKm(ORIGIN, 1.05),
        tags: { amenity: "university" },
      },
      {
        id: "outside-shop",
        name: "Kafe Jauh",
        ...pointNorthByKm(ORIGIN, 1.2),
        tags: { amenity: "cafe" },
      },
    ];

    const result = scoreLocation({
      point: ORIGIN,
      radiusKm: 1,
      pois,
      calibration: { kafe: 1.0 },
    });

    const kafe = result.categories.find((c) => c.category === "kafe")!;
    expect(kafe.demand).toBe(0);
    expect(kafe.supply).toBe(0);
    expect(kafe.competitorCount).toBe(0);
    expect(result.totalBusinesses).toBe(0);
  });

  it("handles empty area gracefully", () => {
    const result = scoreLocation({
      point: ORIGIN,
      radiusKm: 1,
      pois: [],
      calibration: { kuliner: 1.0 },
    });

    const kuliner = result.categories.find((c) => c.category === "kuliner")!;
    expect(kuliner.demand).toBe(0);
    expect(kuliner.supply).toBe(0);
    expect(kuliner.ratio).toBe(0);
    expect(kuliner.score).toBe(0);
    expect(kuliner.label).toBe("Jenuh / berisiko");
    expect(result.confidence.level).toBe("Rendah");
    expect(result.confidence.totalBusinesses).toBe(0);
  });

  it("returns score null and label null when calibration key is missing", () => {
    const pois: RawPoi[] = [
      {
        id: "kampus-1",
        name: "Kampus",
        ...pointNorthByKm(ORIGIN, 0.5),
        tags: { amenity: "university" },
      },
    ];

    const result = scoreLocation({
      point: ORIGIN,
      radiusKm: 1,
      pois,
      calibration: { kuliner: 1.0 },
    });

    const laundry = result.categories.find((c) => c.category === "laundry")!;
    expect(laundry.ratio).toBeCloseTo(1.5, 4);
    expect(laundry.calibrationK).toBeNull();
    expect(laundry.score).toBeNull();
    expect(laundry.label).toBeNull();
  });

  it("includes manual competitors and scales residential buildings by 100", () => {
    const pois: RawPoi[] = Array.from({ length: 100 }, (_, idx) => ({
      id: `house-${idx}`,
      name: null,
      ...ORIGIN,
      tags: { building: "house" },
    }));

    const result = scoreLocation({
      point: ORIGIN,
      radiusKm: 1,
      pois,
      manualCompetitors: [
        {
          id: "manual-1",
          category: "minimarket",
          name: "Warung Pak Budi",
          ...ORIGIN,
        },
      ],
      calibration: { minimarket: 1.0 },
    });

    const minimarket = result.categories.find((c) => c.category === "minimarket")!;
    expect(minimarket.demand).toBeCloseTo(3.0, 4);
    expect(minimarket.supply).toBeCloseTo(1.0, 4);
    expect(minimarket.manualCompetitorCount).toBe(1);
    expect(minimarket.competitorCount).toBe(1);
    expect(minimarket.ratio).toBeCloseTo(1.5, 4);
  });
});

describe("loadCalibration", () => {
  it("returns empty object when file does not exist", () => {
    expect(loadCalibration("data/nonexistent-calibration.json")).toEqual({});
  });
});
