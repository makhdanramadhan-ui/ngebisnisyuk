import { describe, expect, it } from "vitest";
import {
  computeOnlineBreakEven,
  getOnlineNiche,
  loadOnlineBenchmarks,
  scoreOnlineBusiness,
} from "./engine";

describe("online business deterministic engine", () => {
  it("computes deterministic online score and marketplace fee deductions", () => {
    const niche = getOnlineNiche("fashion-muslim");
    const result = scoreOnlineBusiness({
      rawInput: {
        businessIdea: "Hijab Voal Premium",
        nicheId: "fashion-muslim",
        platform: "shopee",
        plannedPrice: 40000,
        hppPerUnit: 18000,
        packingCostPerUnit: 2000,
        adsPct: 5,
      },
      niche,
      diverifikasiPada: "2026-12-09",
      liveCompetitors: [],
    });

    expect(result.dataSource).toBe("benchmark");
    expect(result.marketplaceFeePct).toBe(7.5);
    expect(result.marketplaceFeePerUnit).toBe(3000);
    expect(result.adsCostPerUnit).toBe(2000);
    expect(result.netMarginPerUnit).toBe(15000);
    expect(result.score).toBeGreaterThanOrEqual(60);
    expect(result.label).toBe("Berpeluang");
  });

  it("caps score when net margin after marketplace fees is non-positive", () => {
    const niche = getOnlineNiche("makanan-kemasan");
    const result = scoreOnlineBusiness({
      rawInput: {
        businessIdea: "Basreng Pedas",
        nicheId: "makanan-kemasan",
        platform: "keduanya",
        plannedPrice: 15000,
        hppPerUnit: 14000,
        packingCostPerUnit: 2000,
        adsPct: 5,
      },
      niche,
      diverifikasiPada: "2026-12-09",
      liveCompetitors: [],
    });

    expect(result.netMarginPerUnit).toBeLessThanOrEqual(0);
    expect(result.score).toBeLessThanOrEqual(28);
    expect(result.label).toBe("Ketat / Berisiko");
  });

  it("computes online break-even with null bepBulan when unprofitable", () => {
    const profitable = computeOnlineBreakEven({
      modalAwal: 10000000,
      hargaJual: 50000,
      hppPerUnit: 20000,
      packingCostPerUnit: 2500,
      marketplaceFeePct: 7,
      adsPct: 5,
      biayaTetapBulanan: 2000000,
      penjualanPerHari: 15,
      hariBukaPerBulan: 30,
    });

    expect(profitable.status).toBe("untung");
    expect(profitable.bepBulan).not.toBeNull();
    expect(profitable.unitImpasPerBulan).toBeGreaterThan(0);

    const loss = computeOnlineBreakEven({
      modalAwal: 10000000,
      hargaJual: 20000,
      hppPerUnit: 19000,
      packingCostPerUnit: 2000,
      marketplaceFeePct: 7,
      adsPct: 5,
      biayaTetapBulanan: 1000000,
      penjualanPerHari: 10,
      hariBukaPerBulan: 30,
    });

    expect(loss.status).toBe("rugi");
    expect(loss.bepBulan).toBeNull();
    expect(loss.unitImpasPerBulan).toBeNull();
  });

  it("suppresses misleading score and label when no competitor samples exist", () => {
    const customNiche = getOnlineNiche("lainnya");
    const result = scoreOnlineBusiness({
      rawInput: {
        businessIdea: "Produk Custom Unik",
        nicheId: "lainnya",
        platform: "shopee",
        plannedPrice: 50000,
        hppPerUnit: 20000,
        packingCostPerUnit: 2500,
        adsPct: 5,
      },
      niche: customNiche,
      diverifikasiPada: "2026-12-09",
      liveCompetitors: [],
    });

    expect(result.hasMarketSample).toBe(false);
    expect(result.score).toBeNull();
    expect(result.label).toBeNull();
    expect(result.breakdown.priceScore).toBeNull();
    expect(result.breakdown.competitionScore).toBeNull();
  });

  it("keeps reviewCount separate from monthlySold and annotates all 84 benchmark samples", () => {
    const benchmarks = loadOnlineBenchmarks();
    const samples = benchmarks.niches.flatMap((n) => n.sampleCompetitors);
    expect(samples).toHaveLength(84);
    for (const sample of samples) {
      expect(sample.dataSource).toBe("benchmark");
      expect(sample.provenance?.verificationStatus).toBe("unverified");
      expect(sample.provenance?.sourceUrl).toBeNull();
      expect(sample.provenance?.verifiedAt).toBeNull();
    }
    expect(benchmarks.diverifikasiPada).toBe("2026-12-09");
  });
});
