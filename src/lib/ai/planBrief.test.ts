import { describe, expect, it } from "vitest";
import type { BusinessCategory, ScoringResult } from "@/lib/scoring/types";
import type { ReportRow } from "@/lib/supabase/reports";
import { buildOfflinePlanBrief } from "./planBrief";

type Competitor = ScoringResult["competitors"][number];

function competitor(
  id: string,
  name: string | null,
  category: BusinessCategory,
  distanceKm: number,
): Competitor {
  return { id, name, category, lat: -6.6, lng: 106.8, distanceKm, isManual: false };
}

function gymReport(competitors: Competitor[]): ReportRow {
  return {
    id: "r1",
    lat: -6.6,
    lng: 106.8,
    radius_km: 1,
    address: "Bogor",
    title: null,
    business_plan: { jenis: "gym" },
    extras: {},
    ai_advice: null,
    scores: {
      point: { lat: -6.6, lng: 106.8 },
      radiusKm: 1,
      confidence: { level: "Tinggi", totalBusinesses: competitors.length, scaledCount: 0 },
      totalBusinesses: competitors.length,
      categories: [],
      competitors,
      demandPoints: [],
    },
  } as unknown as ReportRow;
}

describe("buildOfflinePlanBrief", () => {
  it("lists same-category competitors by name, nearest first", () => {
    const brief = buildOfflinePlanBrief(
      gymReport([
        competitor("a", "Gold's Gym", "gym", 0.9),
        competitor("b", "Apotek Sehat", "apotek", 0.1),
        competitor("c", null, "gym", 0.4),
        competitor("d", "Fit Hub", "gym", 0.2),
      ]),
    );

    const list = JSON.parse(brief.note).daftar_kompetitor_sejenis;
    expect(list.total).toBe(3);
    expect(list.kompetitor.map((item: { nama: string }) => item.nama)).toEqual([
      "Fit Hub",
      "Tanpa nama di OSM",
      "Gold's Gym",
    ]);
  });

  it("caps the listed competitors while reporting the full total", () => {
    const many = Array.from({ length: 75 }, (_, index) =>
      competitor(`g${index}`, `Gym ${index}`, "gym", (75 - index) / 100),
    );

    const list = JSON.parse(buildOfflinePlanBrief(gymReport(many)).note).daftar_kompetitor_sejenis;
    expect(list.total).toBe(75);
    expect(list.ditampilkan).toBe(60);
    expect(list.kompetitor).toHaveLength(60);
    expect(list.kompetitor[0].nama).toBe("Gym 74");
  });
});
