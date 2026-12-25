import { describe, expect, it } from "vitest";
import {
  computeOnlineBreakEven,
  getOnlineNiche,
  loadOnlineBenchmarks,
  matchOnlineNicheByQuery,
  resolveOnlineNiche,
  scoreOnlineBusiness,
} from "./engine";
import type { OnlineNicheBenchmark } from "./types";
import { classifyCompetitorUrl, isSafeHttpUrl, isShopUrl } from "./urls";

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

  it("keeps reviewCount separate from monthlySold and annotates verified vs unverified benchmark samples", () => {
    const benchmarks = loadOnlineBenchmarks();
    expect(benchmarks.niches).toHaveLength(20);
    const samples = benchmarks.niches.flatMap((n) => n.sampleCompetitors);
    expect(samples.length).toBeGreaterThanOrEqual(84);

    let verifiedCount = 0;
    let unverifiedCount = 0;
    for (const sample of samples) {
      expect(sample.dataSource).toBe("benchmark");
      if (sample.provenance?.verificationStatus === "verified") {
        verifiedCount += 1;
        expect(sample.provenance.verifiedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      } else {
        unverifiedCount += 1;
        expect(sample.provenance?.verificationStatus).toBe("unverified");
        if (sample.provenance?.sourceUrl) {
          expect(isSafeHttpUrl(sample.provenance.sourceUrl)).toBe(true);
        }
        if (sample.provenance?.verifiedAt) {
          expect(sample.provenance.verifiedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        }
      }
    }
    expect(verifiedCount).toBeGreaterThan(0);
    expect(verifiedCount + unverifiedCount).toBe(samples.length);
    expect(benchmarks.diverifikasiPada).toMatch(/^\d{4}-\d{2}-\d{2}$/);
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
    expect(classifyCompetitorUrl("https://shopee.co.id/hijab-voal-i.123.456", "Shopee")).toBe(
      "product",
    );
    expect(classifyCompetitorUrl("https://www.google.com/search?ibp=oshop&q=kopi", "Shopee")).toBe(
      "aggregator",
    );
    expect(classifyCompetitorUrl("https://shopee.co.id/search?keyword=hijab", "Shopee")).toBe(
      "search",
    );
    expect(classifyCompetitorUrl("javascript:alert(1)", "Shopee")).toBe("none");
  });

  it("classifies marketplace hosts by exact domain or subdomain instead of substring", () => {
    const spoofed: Array<[string, string]> = [
      ["https://shopee.co.id.evil.example/hijab", "Shopee"],
      ["https://evilshopee.co.id/hijab", "Shopee"],
      ["https://tokopedia.com.attacker.test/produk", "Tokopedia"],
      ["https://blibli.com.evil.example/p/hijab", "Blibli"],
      ["https://lazada.co.id.evil.example/products/hijab", "Lazada"],
    ];
    for (const [url, platform] of spoofed) {
      expect(classifyCompetitorUrl(url, platform)).toBe("aggregator");
    }

    expect(classifyCompetitorUrl("https://www.tokopedia.com/naylahijab/hijab", "Tokopedia")).toBe(
      "product",
    );
    expect(classifyCompetitorUrl("https://www.blibli.com/p/hijab", "Blibli")).toBe("product");
    expect(classifyCompetitorUrl("https://www.lazada.co.id/products/hijab", "Lazada")).toBe(
      "product",
    );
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

  it("marks unverified benchmark runs as illustrative and verified benchmark niches as measured", () => {
    const unverifiedNiche: OnlineNicheBenchmark = {
      ...getOnlineNiche("fashion-muslim"),
      sampleCompetitors: [
        {
          id: "bm-unverified-1",
          name: "Contoh Ilustrasi",
          shopName: "Toko Ilustrasi",
          platform: "Shopee",
          price: 40000,
          monthlySold: 500,
          rating: 4.8,
          isManual: false,
          dataSource: "benchmark",
          provenance: {
            sourceName: "Kurasi internal",
            verifiedAt: null,
            sourceUrl: null,
            verificationStatus: "unverified",
          },
        },
      ],
    };
    const illustrativeResult = scoreOnlineBusiness({
      rawInput: {
        businessIdea: "Hijab Voal",
        nicheId: "fashion-muslim",
        platform: "shopee",
        plannedPrice: 40000,
        hppPerUnit: 18000,
      },
      niche: unverifiedNiche,
      diverifikasiPada: "2026-12-09",
      liveCompetitors: [],
    });

    expect(illustrativeResult.measuredConfidence).toBe("illustrative");
    expect(illustrativeResult.sourceQuality).toBe("illustrative-benchmark");
    expect(illustrativeResult.verifiedCompetitorCount).toBe(0);
    expect(illustrativeResult.illustrativeCompetitorCount).toBe(1);

    const skincareNiche = getOnlineNiche("skincare-lokal");
    const skincareResult = scoreOnlineBusiness({
      rawInput: {
        businessIdea: "Sunscreen Gel",
        nicheId: "skincare-lokal",
        platform: "keduanya",
        plannedPrice: 42000,
        hppPerUnit: 16000,
      },
      niche: skincareNiche,
      diverifikasiPada: "2026-12-18",
      liveCompetitors: [],
    });

    expect(skincareResult.measuredConfidence).toBe("measured");
    expect(skincareResult.sourceQuality).toBe("verified-benchmark");
    expect(skincareResult.verifiedCompetitorCount).toBe(skincareNiche.sampleCompetitors.length);
    expect(skincareResult.illustrativeCompetitorCount).toBe(0);
  });

  it("resolves benchmark niche first by exact ID and keyword match before falling back", () => {
    const exact = resolveOnlineNiche("fashion-muslim", "Produk Custom");
    expect(exact.id).toBe("fashion-muslim");

    const byKeyword = resolveOnlineNiche("lainnya", "Dimsum Ayam");
    expect(byKeyword.id).toBe("frozen-food-siap-saji");
    expect(matchOnlineNicheByQuery("Dimsum Ayam")?.id).toBe("frozen-food-siap-saji");

    const custom = resolveOnlineNiche("lainnya", "Lampu Akuarium Aquascape");
    expect(custom.id).toBe("lainnya");
    expect(custom.sampleCompetitors).toEqual([]);
    expect(matchOnlineNicheByQuery("Lampu Akuarium Aquascape")).toBeNull();
  });

  it("recognizes verified benchmark competitors as measured and applies platform-aware pooling when >= 4 match", () => {
    const makeVerified = (id: string, platform: "Shopee" | "Tokopedia", price: number) => ({
      id,
      name: `Produk ${id}`,
      shopName: `Toko ${id}`,
      platform,
      price,
      monthlySold: 800,
      rating: 4.9,
      isManual: false,
      dataSource: "benchmark" as const,
      provenance: {
        sourceName: `Observasi publik ${platform} Indonesia`,
        verifiedAt: "2026-12-14",
        sourceUrl:
          platform === "Shopee"
            ? "https://shopee.co.id/contoh"
            : "https://www.tokopedia.com/contoh",
        verificationStatus: "verified" as const,
      },
    });

    const verifiedNiche: OnlineNicheBenchmark = {
      id: "fashion-muslim",
      label: "Fashion & Hijab",
      contohProduk: "Hijab Voal",
      trendScore: 84,
      feePct: { shopee: 7.5, tokopedia: 6.5 },
      permits: [],
      sampleCompetitors: [
        makeVerified("s1", "Shopee", 35000),
        makeVerified("s2", "Shopee", 38000),
        makeVerified("s3", "Shopee", 42000),
        makeVerified("s4", "Shopee", 45000),
        makeVerified("t1", "Tokopedia", 55000),
        makeVerified("t2", "Tokopedia", 59000),
        makeVerified("t3", "Tokopedia", 62000),
        makeVerified("t4", "Tokopedia", 65000),
      ],
    };

    const shopeeOnly = scoreOnlineBusiness({
      rawInput: {
        businessIdea: "Hijab Voal",
        nicheId: "fashion-muslim",
        platform: "shopee",
        plannedPrice: 40000,
        hppPerUnit: 18000,
      },
      niche: verifiedNiche,
      diverifikasiPada: "2026-12-14",
      liveCompetitors: [],
    });

    expect(shopeeOnly.sourceQuality).toBe("verified-benchmark");
    expect(shopeeOnly.measuredConfidence).toBe("measured");
    expect(shopeeOnly.competitors).toHaveLength(4);
    expect(shopeeOnly.verifiedCompetitorCount).toBe(4);
    expect(shopeeOnly.illustrativeCompetitorCount).toBe(0);
    expect(shopeeOnly.competitors.every((c) => c.platform === "Shopee")).toBe(true);

    const bothPlatforms = scoreOnlineBusiness({
      rawInput: {
        businessIdea: "Hijab Voal",
        nicheId: "fashion-muslim",
        platform: "keduanya",
        plannedPrice: 45000,
        hppPerUnit: 18000,
      },
      niche: verifiedNiche,
      diverifikasiPada: "2026-12-14",
      liveCompetitors: [],
    });

    expect(bothPlatforms.competitors).toHaveLength(8);
    expect(bothPlatforms.verifiedCompetitorCount).toBe(8);
    expect(bothPlatforms.sourceQuality).toBe("verified-benchmark");
    expect(bothPlatforms.measuredConfidence).toBe("measured");
  });
});
