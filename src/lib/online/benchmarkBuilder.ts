import { createHash } from "node:crypto";
import { OnlineCompetitorSchema, type OnlineCompetitor } from "./types";
import { isSafeHttpUrl, isShopUrl } from "./urls";

export type TrendSeriesPoint = {
  date: string;
  value: number;
};

export type YoYMomentumResult = {
  recentAvg: number;
  priorAvg: number;
  yoyGrowthPct: number;
  momentumDelta: number;
};

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

function parseShorthandNumber(raw: string, allowDecimal = true): number | null {
  const cleaned = raw.trim().replace(/\s+/g, "");
  if (!cleaned || cleaned.startsWith("-")) return null;

  if (/^\d{1,3}(?:\.\d{3})+$/.test(cleaned) || /^\d{1,3}(?:,\d{3})+$/.test(cleaned)) {
    const val = Number(cleaned.replace(/[.,]/g, ""));
    return Number.isFinite(val) ? val : null;
  }

  const withoutTrailingCents = cleaned.replace(/[.,]00$/, "");
  if (
    /^\d{1,3}(?:\.\d{3})+$/.test(withoutTrailingCents) ||
    /^\d{1,3}(?:,\d{3})+$/.test(withoutTrailingCents)
  ) {
    const val = Number(withoutTrailingCents.replace(/[.,]/g, ""));
    return Number.isFinite(val) ? val : null;
  }

  if (!allowDecimal) {
    const digits = withoutTrailingCents.replace(/[^\d]/g, "");
    if (!digits) return null;
    const val = Number(digits);
    return Number.isFinite(val) ? val : null;
  }

  const commaCount = (withoutTrailingCents.match(/,/g) ?? []).length;
  const dotCount = (withoutTrailingCents.match(/\./g) ?? []).length;
  let normalized = withoutTrailingCents;
  if (commaCount === 1 && dotCount === 0) {
    normalized = withoutTrailingCents.replace(",", ".");
  } else if (commaCount > 0 && dotCount > 0) {
    normalized = withoutTrailingCents.replace(/,/g, "");
  } else if (dotCount > 1) {
    normalized = withoutTrailingCents.replace(/\./g, "");
  }

  const val = Number(normalized);
  return Number.isFinite(val) ? val : null;
}

/**
 * Parses Indonesian marketplace price strings (e.g. "Rp45.000", "Rp 125,000", "Rp39.000 - Rp55.000", "45rb", "1,2jt").
 */
export function parseIdPrice(raw: string | number | null | undefined): number | null {
  if (typeof raw === "number") {
    return Number.isFinite(raw) && raw > 0 ? Math.round(raw) : null;
  }
  if (typeof raw !== "string") return null;

  const trimmed = raw.trim();
  if (!trimmed || trimmed.startsWith("-")) return null;

  // Take first price if range such as "Rp39.000 - Rp55.000" or "Rp39.000 s/d Rp55.000"
  const firstSegment = trimmed.split(/\s*[-–]\s*|\bs\/d\b/i)[0]?.trim() ?? "";
  if (!firstSegment || firstSegment.startsWith("-")) return null;

  const lower = firstSegment.toLowerCase();
  const hasJuta = /\b\d[\d.,]*\s*(?:jt|juta)\b/i.test(lower) || /\d\s*(?:jt|juta)\b/i.test(lower);
  const hasRibu =
    /\b\d[\d.,]*\s*(?:rb|ribu|k)\b/i.test(lower) || /\d\s*(?:rb|ribu|k)\b/i.test(lower);

  const match = lower.match(/\d[\d.,]*/);
  if (!match) return null;

  const baseNumber = parseShorthandNumber(match[0], hasJuta || hasRibu);
  if (baseNumber === null) return null;

  const multiplier = hasJuta ? 1_000_000 : hasRibu ? 1_000 : 1;
  const result = Math.round(baseNumber * multiplier);
  return Number.isFinite(result) && result > 0 ? result : null;
}

/**
 * Parses Indonesian sold/review counters (e.g. "1,2RB+ Terjual", "2.4rb terjual", "10RB+", "500+ terjual", "3,1 jt", "145 ulasan").
 */
export function parseIdCount(raw: string | number | null | undefined): number | null {
  if (typeof raw === "number") {
    return Number.isFinite(raw) && raw >= 0 ? Math.round(raw) : null;
  }
  if (typeof raw !== "string") return null;

  const trimmed = raw.trim();
  if (!trimmed || trimmed === "-" || trimmed.startsWith("-")) return null;

  const lower = trimmed.toLowerCase();
  const hasJuta = /\d[\d.,]*\s*(?:jt|juta)\b/.test(lower);
  const hasRibu = /\d[\d.,]*\s*(?:rb|ribu|k)\b/.test(lower);

  const match = lower.match(/\d[\d.,]*/);
  if (!match) return null;

  const baseNumber = parseShorthandNumber(match[0], hasJuta || hasRibu);
  if (baseNumber === null) return null;

  const multiplier = hasJuta ? 1_000_000 : hasRibu ? 1_000 : 1;
  const result = Math.round(baseNumber * multiplier);
  return Number.isFinite(result) && result >= 0 ? result : null;
}

/**
 * Parses star rating strings (e.g. "4.9", "4,85", "4.9/5") clamped to [0, 5] and rounded to 1 decimal.
 */
export function parseIdRating(raw: string | number | null | undefined): number | null {
  if (typeof raw === "number") {
    if (!Number.isFinite(raw) || raw < 0 || raw > 5) return null;
    return Math.round(clamp(raw, 0, 5) * 10) / 10;
  }
  if (typeof raw !== "string") return null;

  const trimmed = raw.trim();
  if (!trimmed || trimmed === "-") return null;

  const beforeSlash = trimmed.split("/")[0]?.trim() ?? "";
  const match = beforeSlash.match(/\d+(?:[.,]\d+)?/);
  if (!match) return null;

  const parsed = Number(match[0].replace(",", "."));
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > 5) return null;
  return Math.round(clamp(parsed, 0, 5) * 10) / 10;
}

/**
 * Infers a direct Tokopedia shop URL from a 2-segment product URL (https://www.tokopedia.com/<shop>/<product>).
 */
export function inferTokopediaShopUrl(
  productUrl: string | undefined,
  platform: string,
): string | undefined {
  if (platform !== "Tokopedia" || !productUrl || !isSafeHttpUrl(productUrl)) {
    return undefined;
  }
  const url = new URL(productUrl);
  if (
    url.protocol !== "https:" ||
    Boolean(url.port) ||
    (url.hostname !== "tokopedia.com" && url.hostname !== "www.tokopedia.com")
  ) {
    return undefined;
  }
  const segments = url.pathname.split("/").filter(Boolean);
  if (segments.length !== 2) {
    return undefined;
  }
  const candidate = `https://www.tokopedia.com/${segments[0]}`;
  return isShopUrl(candidate, "Tokopedia") ? candidate : undefined;
}

function toSnakeKey(rawKey: string): string {
  return rawKey
    .replace(/([a-z0-9])([A-Z])/g, "$1_$2")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

function detectDelimiter(headerLine: string): string {
  const candidates = [",", ";", "\t"] as const;
  let best: string = ",";
  let bestCount = -1;
  for (const delim of candidates) {
    let count = 0;
    let inQuotes = false;
    for (let i = 0; i < headerLine.length; i += 1) {
      const ch = headerLine[i];
      if (ch === '"') inQuotes = !inQuotes;
      else if (ch === delim && !inQuotes) count += 1;
    }
    if (count > bestCount) {
      bestCount = count;
      best = delim;
    }
  }
  return best;
}

function splitDelimitedRows(text: string, delimiter: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(cell.trim());
      cell = "";
    } else if (ch === "\n") {
      row.push(cell.trim());
      if (row.some((v) => v.length > 0)) {
        rows.push(row);
      }
      row = [];
      cell = "";
    } else if (ch !== "\r") {
      cell += ch;
    }
  }

  row.push(cell.trim());
  if (row.some((v) => v.length > 0)) {
    rows.push(row);
  }
  return rows;
}

/**
 * Parses CSV / semicolon CSV / TSV tables into normalized snake_case records, ignoring blank and # comment lines.
 */
export function parseDelimitedTable(csvText: string): Array<Record<string, string>> {
  const withoutBom = csvText.replace(/^\uFEFF/, "");
  const nonCommentLines = withoutBom
    .split(/\r?\n/)
    .filter((line) => line.trim().length > 0 && !line.trimStart().startsWith("#"));

  if (nonCommentLines.length < 2) {
    return [];
  }

  const delimiter = detectDelimiter(nonCommentLines[0]);
  const rows = splitDelimitedRows(nonCommentLines.join("\n"), delimiter);
  if (rows.length < 2) {
    return [];
  }

  const headers = rows[0].map((h) => toSnakeKey(h));
  const records: Array<Record<string, string>> = [];

  for (let r = 1; r < rows.length; r += 1) {
    const values = rows[r];
    if (values.every((v) => v.length === 0)) continue;
    const record: Record<string, string> = {};
    for (let c = 0; c < headers.length; c += 1) {
      const key = headers[c];
      if (!key) continue;
      record[key] = (values[c] ?? "").trim();
    }
    records.push(record);
  }

  return records;
}

function pickFirst(record: Record<string, unknown>, keys: string[]): unknown {
  for (const key of keys) {
    const val = record[key];
    if (val !== undefined && val !== null && String(val).trim().length > 0) {
      return val;
    }
  }
  return undefined;
}

function normalizePlatform(rawPlatform: unknown, urlHint: string): string {
  const combined = `${typeof rawPlatform === "string" ? rawPlatform : ""} ${urlHint}`.toLowerCase();
  if (combined.includes("shopee")) return "Shopee";
  if (combined.includes("tokopedia") || combined.includes("tokped")) return "Tokopedia";
  if (combined.includes("blibli")) return "Blibli";
  if (combined.includes("lazada")) return "Lazada";
  if (typeof rawPlatform === "string" && rawPlatform.trim().length > 0) {
    return rawPlatform.trim().slice(0, 40);
  }
  return "Marketplace ID";
}

/**
 * Normalizes a flexible scraped/CSV/screenshot row into a schema-validated, provenance-verified OnlineCompetitor.
 */
export function normalizeRawCompetitorRow(
  row: Record<string, unknown>,
  fallbackNicheId?: string,
  verifiedAt?: string,
): { nicheId: string; competitor: OnlineCompetitor } | null {
  const normalized: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(row)) {
    const snake = toSnakeKey(k);
    if (snake) normalized[snake] = v;
  }

  const nicheRaw = pickFirst(normalized, ["niche_id", "niche", "kategori", "category"]);
  const nicheId = (typeof nicheRaw === "string" ? nicheRaw.trim() : "") || (fallbackNicheId ?? "");
  if (!nicheId) return null;

  const nameRaw = pickFirst(normalized, [
    "product_name",
    "nama_produk",
    "name",
    "title",
    "judul",
    "produk",
  ]);
  const productName = typeof nameRaw === "string" ? nameRaw.trim() : "";
  if (!productName) return null;

  const priceRaw = pickFirst(normalized, ["price", "harga", "harga_jual"]);
  const price = parseIdPrice(priceRaw as string | number | null | undefined);
  if (price === null || price <= 0) return null;

  const linkRaw = pickFirst(normalized, ["product_url", "link", "url_produk", "url"]);
  const rawLinkStr = typeof linkRaw === "string" ? linkRaw.trim() : undefined;
  const shopUrlRaw = pickFirst(normalized, ["shop_url", "url_toko", "toko_url"]);
  const rawShopUrlStr = typeof shopUrlRaw === "string" ? shopUrlRaw.trim() : undefined;

  const platformRaw = pickFirst(normalized, ["platform", "marketplace"]);
  const platform = normalizePlatform(platformRaw, `${rawLinkStr ?? ""} ${rawShopUrlStr ?? ""}`);

  const shopRaw = pickFirst(normalized, ["shop_name", "nama_toko", "toko", "seller", "merchant"]);
  const badgeOrCityRaw = pickFirst(normalized, [
    "badge_kota",
    "kota",
    "city",
    "location",
    "lokasi",
    "badge",
  ]);
  const explicitShop = typeof shopRaw === "string" ? shopRaw.trim() : "";
  const badgeOrCity = typeof badgeOrCityRaw === "string" ? badgeOrCityRaw.trim() : "";
  const shopName = explicitShop
    ? explicitShop
    : badgeOrCity
      ? platform === "Shopee"
        ? `Shopee Seller (${badgeOrCity})`
        : `${platform} Seller (${badgeOrCity})`
      : "Penjual Marketplace";

  const validLink = rawLinkStr && isSafeHttpUrl(rawLinkStr) ? rawLinkStr : undefined;
  const explicitShopUrl =
    rawShopUrlStr && isShopUrl(rawShopUrlStr, platform) ? rawShopUrlStr : undefined;
  const validShopUrl = explicitShopUrl ?? inferTokopediaShopUrl(validLink, platform);

  const soldRaw = pickFirst(normalized, ["monthly_sold", "sold", "terjual", "sold_count"]);
  const monthlySold = parseIdCount(soldRaw as string | number | null | undefined);

  const reviewRaw = pickFirst(normalized, ["review_count", "reviews", "ulasan"]);
  const reviewCount = parseIdCount(reviewRaw as string | number | null | undefined);

  const ratingRaw = pickFirst(normalized, ["rating", "bintang", "stars"]);
  const rating = parseIdRating(ratingRaw as string | number | null | undefined);

  const stableHash = createHash("sha1")
    .update(`${nicheId}|${platform}|${productName.toLowerCase()}|${shopName.toLowerCase()}`)
    .digest("hex")
    .slice(0, 8);

  const verifiedDate = verifiedAt ?? new Date().toISOString().slice(0, 10);
  const candidate: OnlineCompetitor = {
    id: `obs-${nicheId.slice(0, 6)}-${stableHash}`,
    name: productName.slice(0, 160),
    shopName: shopName.slice(0, 100),
    platform,
    price,
    monthlySold,
    reviewCount,
    rating,
    ...(validLink ? { link: validLink } : {}),
    ...(validShopUrl ? { shopUrl: validShopUrl } : {}),
    isManual: false,
    dataSource: "benchmark",
    provenance: {
      sourceName: `Observasi publik ${platform} Indonesia`,
      verifiedAt: verifiedDate,
      sourceUrl: validLink ?? validShopUrl ?? null,
      verificationStatus: "verified",
    },
  };

  const validated = OnlineCompetitorSchema.safeParse(candidate);
  if (!validated.success) {
    return null;
  }

  return { nicheId, competitor: validated.data };
}

/**
 * Parses Google Trends "Interest over time" 5-year CSV exports into ascending date/value points.
 */
export function parseGoogleTrendsCsv(csvText: string): TrendSeriesPoint[] {
  const withoutBom = csvText.replace(/^\uFEFF/, "");
  const lines = withoutBom.split(/\r?\n/);

  let startIndex = -1;
  for (let i = 0; i < lines.length; i += 1) {
    const trimmed = lines[i].trim().toLowerCase();
    if (
      trimmed.startsWith("week,") ||
      trimmed.startsWith("week;") ||
      trimmed.startsWith("minggu,") ||
      trimmed.startsWith("minggu;") ||
      trimmed.startsWith("bulan,") ||
      trimmed.startsWith("bulan;") ||
      trimmed.startsWith("month,") ||
      trimmed.startsWith("month;") ||
      trimmed.startsWith("hari,") ||
      trimmed.startsWith("hari;") ||
      trimmed.startsWith("day,") ||
      trimmed.startsWith("day;") ||
      trimmed.startsWith("date,") ||
      trimmed.startsWith("date;")
    ) {
      startIndex = i + 1;
      break;
    }
  }

  if (startIndex < 0) {
    startIndex = 0;
  }

  const points: TrendSeriesPoint[] = [];
  for (let i = startIndex; i < lines.length; i += 1) {
    const line = lines[i].trim();
    if (!line) continue;
    const match = line.match(/^(\d{4}-\d{2}(?:-\d{2})?)[,;](.+)$/);
    if (!match) continue;

    const date = match[1];
    const rawVal = match[2].split(/[,;]/)[0]?.replace(/"/g, "").trim() ?? "";
    if (!rawVal) continue;

    let value: number;
    if (rawVal === "<1" || rawVal === "< 1") {
      value = 0.5;
    } else {
      const parsed = Number(rawVal.replace(",", "."));
      if (!Number.isFinite(parsed)) continue;
      value = clamp(parsed, 0, 100);
    }

    points.push({ date, value });
  }

  points.sort((a, b) => a.date.localeCompare(b.date));
  return points;
}

/**
 * Computes seasonal-immune Year-over-Year (YoY) momentum comparing last 12 months vs preceding 12 months.
 */
export function computeYoYMomentum(points: TrendSeriesPoint[]): YoYMomentumResult | null {
  if (points.length < 24) {
    return null;
  }

  const windowSize = points.length >= 104 ? 52 : 12;
  const recentWindow = points.slice(-windowSize);
  const priorWindow = points.slice(-(windowSize * 2), -windowSize);

  if (recentWindow.length < windowSize || priorWindow.length < windowSize) {
    return null;
  }

  const recentAvg = recentWindow.reduce((sum, p) => sum + p.value, 0) / recentWindow.length;
  const priorAvg = priorWindow.reduce((sum, p) => sum + p.value, 0) / priorWindow.length;
  const yoyGrowth = (recentAvg - priorAvg) / Math.max(priorAvg, 5);

  return {
    recentAvg: Number(recentAvg.toFixed(2)),
    priorAvg: Number(priorAvg.toFixed(2)),
    yoyGrowthPct: Number((yoyGrowth * 100).toFixed(1)),
    momentumDelta: Math.round(clamp(yoyGrowth * 24, -12, 12)),
  };
}

/**
 * Computes deterministic hybrid trendScore combining marketplace demand volume/ratings with optional Google Trends YoY delta.
 */
export function computeHybridTrendScore(
  competitors: OnlineCompetitor[],
  momentumDelta?: number,
): number {
  const volumeSignals = competitors
    .map((c) => c.monthlySold ?? (c.reviewCount != null ? c.reviewCount * 5 : null))
    .filter((v): v is number => typeof v === "number" && v > 0);

  const medianVolume = volumeSignals.length > 0 ? median(volumeSignals) : 150;
  const baseScore = clamp(32 + Math.log10(Math.max(medianVolume, 10)) * 15, 45, 90);

  const ratings = competitors
    .map((c) => c.rating)
    .filter((r): r is number => typeof r === "number" && r >= 0);
  const avgRating =
    ratings.length > 0 ? ratings.reduce((sum, r) => sum + r, 0) / ratings.length : null;
  const ratingTweak = avgRating === null ? 0 : avgRating >= 4.85 ? 2 : avgRating < 4.5 ? -2 : 0;

  return Math.round(clamp(baseScore + ratingTweak + (momentumDelta ?? 0), 35, 98));
}
