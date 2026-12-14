import { describe, expect, it } from "vitest";
import {
  buildCumulativeCashflowSeries,
  buildOfflineMarketDonut,
  buildOfflineSensitivityScenarios,
  buildOnlineSensitivityScenarios,
  buildOnlineUnitDonut,
  buildPriceHistogramBuckets,
  buildSpatialScatterPoints,
} from "./chartMath";
import type { OnlineAnalysisResult } from "@/lib/online/types";
import type { CategoryScoreResult } from "@/lib/scoring/types";

describe("dashboard chartMath helpers", () => {
  it("computes cumulative cashflow and exact BEP month when profitable", () => {
    const series = buildCumulativeCashflowSeries({
      modalAwal: 15_000_000,
      labaBersihBulanan: 5_000_000,
    });

    expect(series.points).toHaveLength(13);
    expect(series.points[0]).toEqual({
      month: 0,
      label: "B0",
      target: -15_000_000,
      pessimistic: -15_000_000,
    });
    expect(series.points[3]?.target).toBe(0);
    expect(series.points[12]?.target).toBe(45_000_000);
    expect(series.bepMonth).toBe(3);
  });

  it("returns null bepMonth when monthly net profit is zero or negative", () => {
    const loss = buildCumulativeCashflowSeries({
      modalAwal: 10_000_000,
      labaBersihBulanan: -500_000,
    });
    expect(loss.bepMonth).toBeNull();
    expect(loss.points[12]?.target).toBeLessThan(0);
  });

  it("builds deterministic 3-scenario sensitivity metrics for offline BEP input", () => {
    const scenarios = buildOfflineSensitivityScenarios({
      modalAwal: 15_000_000,
      hargaJual: 20_000,
      hppPerUnit: 8_000,
      biayaBulanan: 3_000_000,
      penjualanPerHari: 25,
      hariBukaPerBulan: 26,
    });

    expect(scenarios).toHaveLength(3);
    expect(scenarios[1]).toEqual({
      label: "25/hr",
      omzet: 13_000_000,
      totalBiaya: 8_200_000,
      labaBersih: 4_800_000,
      isTarget: true,
    });
    expect(scenarios[0]?.omzet).toBeLessThan(scenarios[1]!.omzet);
    expect(scenarios[2]?.omzet).toBeGreaterThan(scenarios[1]!.omzet);
  });

  it("builds 5-bucket price histogram flagging user price and market median buckets", () => {
    const buckets = buildPriceHistogramBuckets(
      [
        {
          id: "c1",
          name: "A",
          shopName: "Toko A",
          platform: "Shopee",
          price: 35_000,
          isManual: false,
        },
        {
          id: "c2",
          name: "B",
          shopName: "Toko B",
          platform: "Shopee",
          price: 54_000,
          isManual: false,
        },
        {
          id: "c3",
          name: "C",
          shopName: "Toko C",
          platform: "Tokopedia",
          price: 82_000,
          isManual: false,
        },
      ],
      49_000,
      54_000,
    );

    expect(buckets).toHaveLength(5);
    expect(buckets.some((b) => b.hasPlanned)).toBe(true);
    expect(buckets.some((b) => b.hasMedian)).toBe(true);
    expect(buckets.reduce((sum, b) => sum + b.count, 0)).toBe(3);
  });

  it("projects spatial coordinates within normalized [-0.92, 0.92] radius circle", () => {
    const points = buildSpatialScatterPoints({
      center: { lat: -6.5971, lng: 106.806 },
      radiusKm: 1,
      competitors: [
        {
          id: "1",
          name: "Kopi Dekat",
          category: "kafe",
          lat: -6.595,
          lng: 106.808,
          distanceKm: 0.3,
          isManual: false,
        },
        {
          id: "2",
          name: "Kopi Manual Jauh",
          category: "kafe",
          lat: -6.62,
          lng: 106.82,
          distanceKm: 2.9,
          isManual: true,
        },
      ],
      demandPoints: [
        {
          id: "d1",
          name: "Kampus",
          source: "kampus",
          lat: -6.598,
          lng: 106.804,
          distanceKm: 0.2,
        },
      ],
    });

    expect(points).toHaveLength(3);
    for (const p of points) {
      expect(Math.hypot(p.nx, p.ny)).toBeLessThanOrEqual(0.921);
    }
  });

  it("aggregates offline donut slices and handles empty locations cleanly", () => {
    const sampleCats: CategoryScoreResult[] = [
      {
        category: "kuliner",
        name: "Kuliner",
        demand: 10,
        supply: 10,
        ratio: 1,
        calibrationK: 1,
        score: 70,
        label: "Berpeluang",
        competitorCount: 22,
        manualCompetitorCount: 0,
        densityPerKm2: 7,
        sharePct: 38,
        factors: [],
      },
      {
        category: "kafe",
        name: "Kafe",
        demand: 12,
        supply: 6,
        ratio: 2,
        calibrationK: 1,
        score: 78,
        label: "Berpeluang",
        competitorCount: 14,
        manualCompetitorCount: 1,
        densityPerKm2: 4.5,
        sharePct: 24,
        factors: [],
      },
    ];

    const populated = buildOfflineMarketDonut(sampleCats, 36);
    expect(populated[0]?.label).toBe("Kuliner");
    expect(populated[0]?.pct).toBe(61);

    const empty = buildOfflineMarketDonut(sampleCats, 0);
    expect(empty[0]?.label).toBe("Belum ada data");
  });

  it("builds online sensitivity and unit-economics donut cleanly", () => {
    const mockOnline: OnlineAnalysisResult = {
      id: "on-1",
      businessIdea: "Kopi Susu 1L",
      nicheId: "kopi-susu",
      nicheLabel: "Kopi Susu",
      platform: "shopee",
      dataSource: "benchmark",
      diverifikasiPada: "2026-12-01",
      plannedPrice: 50_000,
      hppPerUnit: 22_000,
      packingCostPerUnit: 2_500,
      adsPct: 5,
      marketplaceFeePct: 8,
      marketplaceFeePerUnit: 4_000,
      adsCostPerUnit: 2_500,
      netMarginPerUnit: 19_000,
      netMarginPct: 38,
      priceStats: { min: 35_000, median: 54_000, avg: 52_000, max: 75_000, position: "kompetitif" },
      score: 82,
      label: "Berpeluang",
      breakdown: { marginScore: 86, priceScore: 84, competitionScore: 76, trendScore: 80 },
      competitors: [],
      permits: [],
      createdAt: "2026-12-13T00:00:00.000Z",
    };

    const donut = buildOnlineUnitDonut(mockOnline);
    expect(donut).toHaveLength(5);
    expect(donut[1]?.label).toBe("Laba Bersih");
    expect(donut[1]?.pct).toBe(38);
    expect(donut[2]).toMatchObject({ label: "Potongan Admin", value: 4_000, pct: 8 });
    expect(donut[3]).toMatchObject({ label: "Packing", value: 2_500, pct: 5 });

    const scenarios = buildOnlineSensitivityScenarios(mockOnline, {
      biayaTetapBulanan: 1_000_000,
      penjualanPerHari: 20,
      hariBukaPerBulan: 30,
    });
    expect(scenarios[1]).toEqual({
      label: "20/hr",
      omzet: 30_000_000,
      totalBiaya: 19_600_000,
      labaBersih: 10_400_000,
      isTarget: true,
    });
  });

  it("formats compact price histogram labels using rb/jt in ID and K/M in EN", () => {
    const comps = [
      { id: "p1", name: "X", shopName: "Shop X", platform: "Shopee", price: 500_000, isManual: false },
      { id: "p2", name: "Y", shopName: "Shop Y", platform: "Shopee", price: 2_500_000, isManual: false },
    ];
    const idBuckets = buildPriceHistogramBuckets(comps, 1_500_000, 1_500_000, "id");
    const enBuckets = buildPriceHistogramBuckets(comps, 1_500_000, 1_500_000, "en");

    expect(idBuckets[0]?.rangeLabel).toBe("500rb-900rb");
    expect(enBuckets[0]?.rangeLabel).toBe("500K-900K");
    expect(idBuckets[4]?.shortLabel).toBe("2,3jt");
    expect(enBuckets[4]?.shortLabel).toBe("2.3M");
  });
});
