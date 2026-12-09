import { describe, expect, it } from "vitest";
import { computeOnlineBreakEven, getOnlineNiche, scoreOnlineBusiness } from "./engine";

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
});
