import { describe, expect, it } from "vitest";
import {
  computeHybridTrendScore,
  computeYoYMomentum,
  inferTokopediaShopUrl,
  normalizeRawCompetitorRow,
  parseDelimitedTable,
  parseGoogleTrendsCsv,
  parseIdCount,
  parseIdPrice,
  parseIdRating,
} from "./benchmarkBuilder";

describe("online benchmark builder helpers", () => {
  it("parses Indonesian prices, shorthand counts, and star ratings cleanly", () => {
    expect(parseIdPrice("Rp45.000")).toBe(45000);
    expect(parseIdPrice("Rp 125,000")).toBe(125000);
    expect(parseIdPrice("Rp39.000 - Rp55.000")).toBe(39000);
    expect(parseIdPrice("45rb")).toBe(45000);
    expect(parseIdPrice("1,2jt")).toBe(1200000);
    expect(parseIdPrice("-1000")).toBeNull();

    expect(parseIdCount("1,2RB+ Terjual")).toBe(1200);
    expect(parseIdCount("2.4rb terjual")).toBe(2400);
    expect(parseIdCount("10RB+")).toBe(10000);
    expect(parseIdCount("500+ terjual")).toBe(500);
    expect(parseIdCount("3,1 jt")).toBe(3100000);
    expect(parseIdCount("145 ulasan")).toBe(145);
    expect(parseIdCount("-")).toBeNull();

    expect(parseIdRating("4.9")).toBe(4.9);
    expect(parseIdRating("4,85")).toBe(4.9);
    expect(parseIdRating("4.8/5")).toBe(4.8);
    expect(parseIdRating("7.5")).toBeNull();
  });

  it("infers Tokopedia shop URLs safely from 2-segment product URLs", () => {
    expect(
      inferTokopediaShopUrl("https://www.tokopedia.com/tokohijab/hijab-voal-premium", "Tokopedia"),
    ).toBe("https://www.tokopedia.com/tokohijab");
    expect(
      inferTokopediaShopUrl("https://www.tokopedia.com/search?q=hijab", "Tokopedia"),
    ).toBeUndefined();
    expect(inferTokopediaShopUrl("https://shopee.co.id/naylahijab/123", "Shopee")).toBeUndefined();
  });

  it("parses comma and semicolon CSV tables and normalizes rows with verified provenance", () => {
    const csvSemicolon = [
      "# comment line",
      "niche_id;platform;product_name;shop_name;price;monthly_sold;rating;product_url",
      'fashion-muslim;Tokopedia;"Hijab Voal 115x115";"Toko Hijab BDG";Rp39.000;"1,8RB+ Terjual";4,9;https://www.tokopedia.com/tokohijabbdg/hijab-voal-115x115',
      'fashion-muslim;Shopee;"Bergo Jersey";;"Rp24.000";500+;4.8;https://shopee.co.id/produk-bergo',
    ].join("\n");

    const parsedSemicolon = parseDelimitedTable(csvSemicolon);
    expect(parsedSemicolon).toHaveLength(2);

    const first = normalizeRawCompetitorRow(parsedSemicolon[0], undefined, "2026-12-14");
    expect(first?.nicheId).toBe("fashion-muslim");
    expect(first?.competitor.price).toBe(39000);
    expect(first?.competitor.monthlySold).toBe(1800);
    expect(first?.competitor.shopUrl).toBe("https://www.tokopedia.com/tokohijabbdg");
    expect(first?.competitor.dataSource).toBe("benchmark");
    expect(first?.competitor.provenance?.verificationStatus).toBe("verified");
    expect(first?.competitor.provenance?.verifiedAt).toBe("2026-12-14");

    const second = normalizeRawCompetitorRow(parsedSemicolon[1], undefined, "2026-12-14");
    expect(second?.competitor.shopName).toBe("Penjual Marketplace");
    expect(second?.competitor.monthlySold).toBe(500);

    const csvComma = `product_name,price,badge_kota,rating\n"Hijab Paris",Rp29.500,"Star+ · Kota Bandung",4.8`;
    const parsedComma = parseDelimitedTable(csvComma);
    const withCityFallback = normalizeRawCompetitorRow(
      { ...parsedComma[0], platform: "Shopee" },
      "fashion-muslim",
      "2026-12-14",
    );
    expect(withCityFallback?.competitor.shopName).toBe("Shopee Seller (Star+ · Kota Bandung)");
  });

  it("parses Google Trends 5-year CSV and computes seasonal-immune YoY momentum & hybrid trendScore", () => {
    const rows: string[] = ["Category: All categories", "", "Week,hijab voal: (Indonesia)"];
    const baseDate = new Date("2024-01-07T00:00:00Z");
    for (let i = 0; i < 104; i += 1) {
      const dt = new Date(baseDate.getTime() + i * 7 * 24 * 60 * 60 * 1000);
      const iso = dt.toISOString().slice(0, 10);
      // First 52 weeks avg ~40, last 52 weeks avg ~60 => +50% YoY => momentumDelta = +12
      const val = i < 52 ? "40" : "60";
      rows.push(`${iso},${val}`);
    }
    rows[3] = `${rows[3].split(",")[0]},<1`;

    const points = parseGoogleTrendsCsv(rows.join("\n"));
    expect(points).toHaveLength(104);
    expect(points[0].value).toBe(0.5);

    const yoy = computeYoYMomentum(points);
    expect(yoy).not.toBeNull();
    expect(yoy?.recentAvg).toBe(60);
    expect(yoy?.momentumDelta).toBe(12);

    const sample = normalizeRawCompetitorRow(
      {
        niche_id: "fashion-muslim",
        platform: "Shopee",
        product_name: "Hijab Voal Premium",
        shop_name: "Toko Asli",
        price: "45000",
        monthly_sold: "1500",
        rating: "4.9",
      },
      undefined,
      "2026-12-14",
    )!;

    const scoreNoTrends = computeHybridTrendScore([sample.competitor]);
    const scoreWithYoY = computeHybridTrendScore([sample.competitor], yoy?.momentumDelta);
    expect(scoreWithYoY).toBeGreaterThan(scoreNoTrends);
    expect(scoreWithYoY).toBeLessThanOrEqual(98);
  });
});
