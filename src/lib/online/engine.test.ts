import { describe, expect, it } from "vitest";
import {
  computeOnlineBreakEven,
  getOnlineNiche,
  loadOnlineBenchmarks,
  scoreOnlineBusiness,
} from "./engine";
import { classifyCompetitorUrl, isSafeHttpUrl, isShopUrl } from "./types";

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

  it("validates shop URLs strictly and rejects search/product/unsafe URLs", () => {
    expect(isSafeHttpUrl("https://shopee.co.id/produk-a")).toBe(true);
    expect(isSafeHttpUrl("javascript:alert(1)")).toBe(false);
    expect(isSafeHttpUrl("https://user:pass@shopee.co.id/toko")).toBe(false);

    expect(isShopUrl("https://shopee.co.id/naylahijab", "Shopee")).toBe(true);
    expect(isShopUrl("https://shopee.co.id/shop/123456", "Shopee")).toBe(true);
    expect(isShopUrl("https://www.tokopedia.com/naylahijab", "Tokopedia")).toBe(true);

    expect(isShopUrl("https://shopee.co.id/search?keyword=hijab", "Shopee")).toBe(false);
    expect(isShopUrl("https://www.tokopedia.com/search?st=shop&q=hijab", "Tokopedia")).toBe(false);
    expect(isShopUrl("https://shopee.co.id/product/123/456", "Shopee")).toBe(false);
    expect(isShopUrl("https://shopee.co.id/hijab-voal-i.123.456", "Shopee")).toBe(false);
    expect(isShopUrl("https://www.tokopedia.com/naylahijab/hijab-voal", "Tokopedia")).toBe(false);

    expect(classifyCompetitorUrl("https://shopee.co.id/naylahijab", "Shopee")).toBe("shop");
    expect(classifyCompetitorUrl("https://shopee.co.id/hijab-voal-i.123.456", "Shopee")).toBe("product");
    expect(
      classifyCompetitorUrl("https://www.google.com/search?ibp=oshop&q=kopi", "Shopee"),
    ).toBe("aggregator");
    expect(classifyCompetitorUrl("https://shopee.co.id/search?keyword=hijab", "Shopee")).toBe("search");
    expect(classifyCompetitorUrl("javascript:alert(1)", "Shopee")).toBe("none");
  });

  it("downgrades client preservedLiveCompetitors and spoofed manual provenance on refresh", () => {
    const niche = getOnlineNiche("fashion-muslim");
    const spoofedClientLive = {
      id: "serp-0-1",
      name: "Hijab Voal Live",
      shopName: "Toko Asli",
      platform: "Shopee",
      price: 42000,
      monthlySold: null,
      reviewCount: 120,
      rating: 4.8,
      link: "https://shopee.co.id/hijab-voal-i.10.20",
      isManual: false,
      dataSource: "live" as const,
      provenance: {
        sourceName: "SerpAPI Google Shopping",
        verifiedAt: "2026-12-14T13:00:00.000Z",
        sourceUrl: "https://shopee.co.id/hijab-voal-i.10.20",
        verificationStatus: "verified" as const,
      },
    };
    const result = scoreOnlineBusiness({
      rawInput: {
        businessIdea: "Hijab Voal",
        nicheId: "fashion-muslim",
        platform: "shopee",
        plannedPrice: 40000,
        hppPerUnit: 18000,
        preservedLiveCompetitors: [spoofedClientLive],
        manualCompetitors: [
          {
            id: "manual-1",
            name: "Hijab Manual",
            shopName: "Toko Manual",
            platform: "Shopee",
            price: 41000,
            shopUrl: "https://shopee.co.id/tokomanual",
            isManual: true,
            dataSource: "live",
            provenance: {
              sourceName: "Spoofed",
              verifiedAt: "2026-12-14T13:00:00.000Z",
              sourceUrl: "https://shopee.co.id/tokomanual",
              verificationStatus: "verified",
            },
          },
        ],
      },
      niche,
      diverifikasiPada: "2026-12-09",
      liveCompetitors: [],
      liveStatus: "not-requested",
      liveRequested: false,
    });

    expect(result.dataSource).toBe("benchmark");
    expect(result.measuredConfidence).toBe("illustrative");
    expect(result.verifiedCompetitorCount).toBe(0);
    expect(result.illustrativeCompetitorCount).toBe(2);
    expect(result.retrievedAt).toBeNull();
    expect(result.competitors).toHaveLength(2);
    expect(result.competitors[0].dataSource).toBe("manual");
    expect(result.competitors[0].provenance?.verificationStatus).toBe("unverified");
    expect(result.competitors[0].provenance?.verifiedAt).toBeNull();
    expect(result.competitors[1].dataSource).toBe("benchmark");
    expect(result.competitors[1].provenance?.verificationStatus).toBe("unverified");
    expect(result.competitors[1].provenance?.verifiedAt).toBeNull();
  });

  it("marks benchmark-only runs as illustrative with zero verified competitors", () => {
    const niche = getOnlineNiche("fashion-muslim");
    const result = scoreOnlineBusiness({
      rawInput: {
        businessIdea: "Hijab Voal",
        nicheId: "fashion-muslim",
        platform: "shopee",
        plannedPrice: 40000,
        hppPerUnit: 18000,
      },
      niche,
      diverifikasiPada: "2026-12-09",
      liveCompetitors: [],
    });

    expect(result.measuredConfidence).toBe("illustrative");
    expect(result.sourceQuality).toBe("illustrative-benchmark");
    expect(result.verifiedCompetitorCount).toBe(0);
    expect(result.illustrativeCompetitorCount).toBe(niche.sampleCompetitors.length);
  });
});
