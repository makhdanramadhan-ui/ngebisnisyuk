import { randomUUID } from "node:crypto";
import { closeSync, fstatSync, openSync, readFileSync } from "node:fs";
import path from "node:path";
import {
  OnlineAnalyzeInputSchema,
  OnlineBepInputSchema,
  type OnlineAnalysisResult,
  type OnlineAnalyzeInput,
  type OnlineBenchmarksFile,
  type OnlineBepInput,
  type OnlineBepResult,
  type OnlineCompetitor,
  type OnlineLiveStatus,
  type OnlineMeasuredConfidence,
  type OnlineNicheBenchmark,
  type OnlinePlatform,
  type OnlineScoreLabel,
  type OnlineSourceQuality,
  type PricePosition,
} from "./types";
import { isSafeHttpUrl, isShopUrl } from "./urls";

let cachedBenchmarks: OnlineBenchmarksFile | null = null;
let cachedBenchmarksSignature: string | null = null;

export function loadOnlineBenchmarks(): OnlineBenchmarksFile {
  const filePath = path.join(process.cwd(), "data", "online-benchmarks.json");
  const fd = openSync(filePath, "r");
  try {
    const stats = fstatSync(fd);
    const signature = `${stats.dev}:${stats.ino}:${stats.size}:${stats.mtimeMs}`;
    if (cachedBenchmarks && cachedBenchmarksSignature === signature) {
      return cachedBenchmarks;
    }
    const raw = readFileSync(fd, "utf8");
    cachedBenchmarks = JSON.parse(raw) as OnlineBenchmarksFile;
    cachedBenchmarksSignature = signature;
    return cachedBenchmarks;
  } finally {
    closeSync(fd);
  }
}

const CUSTOM_NICHE_FALLBACK: OnlineNicheBenchmark = {
  id: "lainnya",
  label: "Lainnya / Produk Custom",
  contohProduk: "Produk custom di luar 20 niche acuan",
  trendScore: 72,
  feePct: { shopee: 7.5, tokopedia: 6.5 },
  permits: [
    {
      nama: "Nomor Induk Berusaha (NIB)",
      instansi: "Kementerian Investasi/BKPM (OSS-RBA)",
      wajib: true,
      keterangan: "Identitas resmi usaha perdagangan eceran melalui media elektronik (KBLI 47911).",
      sumber: "https://oss.go.id",
    },
    {
      nama: "Pendaftaran Merek (HKI)",
      instansi: "DJKI Kemenkumham",
      wajib: false,
      keterangan: "Disarankan untuk melindungi merek toko dan produk Anda di marketplace.",
      sumber: "https://dgip.go.id",
    },
  ],
  sampleCompetitors: [],
};

const GENERIC_QUERY_STOPWORDS = new Set([
  "dan",
  "atau",
  "untuk",
  "produk",
  "usaha",
  "toko",
  "online",
  "lokal",
  "murah",
  "premium",
]);

function normalizeSearchWords(text: string): string[] {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

/**
 * Matches a free-text product/niche query against the 20 curated niches in online-benchmarks.json.
 * Requires every meaningful token (length >= 3, non-filler) to match either the niche label/id or sample products.
 */
export function matchOnlineNicheByQuery(query: string): OnlineNicheBenchmark | null {
  const tokens = normalizeSearchWords(query).filter(
    (token) => token.length >= 3 && !GENERIC_QUERY_STOPWORDS.has(token),
  );
  if (tokens.length === 0) {
    return null;
  }

  const data = loadOnlineBenchmarks();
  const matches: Array<{ niche: OnlineNicheBenchmark; rank: number }> = [];

  for (const niche of data.niches) {
    const primaryWords = normalizeSearchWords(`${niche.id} ${niche.label}`);
    const secondaryWords = normalizeSearchWords(niche.contohProduk);

    let rank = 0;
    let allTokensMatched = true;

    for (const token of tokens) {
      if (primaryWords.some((word) => word.startsWith(token))) {
        rank += 2;
      } else if (secondaryWords.some((word) => word.startsWith(token))) {
        rank += 1;
      } else {
        allTokensMatched = false;
        break;
      }
    }

    if (allTokensMatched) {
      matches.push({ niche, rank });
    }
  }

  matches.sort((a, b) => b.rank - a.rank || b.niche.trendScore - a.niche.trendScore);
  return matches[0]?.niche ?? null;
}

/**
 * Resolves benchmark niche first (by exact ID or keyword match), falling back to custom/SerpAPI niche only when uncovered.
 */
export function resolveOnlineNiche(nicheId: string, businessIdea?: string): OnlineNicheBenchmark {
  const data = loadOnlineBenchmarks();
  if (nicheId !== "lainnya") {
    const exactMatch = data.niches.find((n) => n.id === nicheId);
    if (exactMatch) {
      return exactMatch;
    }
  }

  const matchedByIdea = businessIdea ? matchOnlineNicheByQuery(businessIdea) : null;
  if (matchedByIdea) {
    return matchedByIdea;
  }

  if (nicheId !== "lainnya") {
    const matchedById = matchOnlineNicheByQuery(nicheId);
    if (matchedById) {
      return matchedById;
    }
  }

  return CUSTOM_NICHE_FALLBACK;
}

export function getOnlineNiche(nicheId: string): OnlineNicheBenchmark {
  if (nicheId === "lainnya") {
    return CUSTOM_NICHE_FALLBACK;
  }
  const data = loadOnlineBenchmarks();
  return data.niches.find((n) => n.id === nicheId) ?? CUSTOM_NICHE_FALLBACK;
}

export function computeMarketplaceFeePct(
  niche: OnlineNicheBenchmark,
  platform: OnlinePlatform,
): number {
  if (platform === "shopee") return niche.feePct.shopee;
  if (platform === "tokopedia") return niche.feePct.tokopedia;
  return Number(((niche.feePct.shopee + niche.feePct.tokopedia) / 2).toFixed(2));
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function ceilWithPrecision(value: number): number {
  return Math.ceil(Number(value.toFixed(9)));
}

export function scoreOnlineBusiness(params: {
  rawInput: OnlineAnalyzeInput;
  niche: OnlineNicheBenchmark;
  diverifikasiPada: string;
  liveCompetitors: OnlineCompetitor[];
  liveStatus?: OnlineLiveStatus;
  liveRequested?: boolean;
  retrievedAt?: string | null;
}): OnlineAnalysisResult {
  const input = OnlineAnalyzeInputSchema.parse(params.rawInput);
  const manual: OnlineCompetitor[] = (input.manualCompetitors ?? []).map((c) => {
    const validShop = c.shopUrl && isShopUrl(c.shopUrl, c.platform) ? c.shopUrl : undefined;
    const validLink = c.link && isSafeHttpUrl(c.link) ? c.link : undefined;
    const sourceUrl = validShop ?? validLink ?? null;
    return {
      ...c,
      shopUrl: validShop,
      link: validLink,
      isManual: true,
      dataSource: "manual" as const,
      provenance: {
        sourceName: "Input manual pengguna (belum diverifikasi independen)",
        verifiedAt: null,
        sourceUrl,
        verificationStatus: "unverified" as const,
      },
    };
  });

  const hasFreshLive = params.liveCompetitors.length > 0;
  const retainedFromClient: OnlineCompetitor[] = !hasFreshLive
    ? (input.preservedLiveCompetitors ?? []).map((c) => {
        const validShop = c.shopUrl && isShopUrl(c.shopUrl, c.platform) ? c.shopUrl : undefined;
        const validLink = c.link && isSafeHttpUrl(c.link) ? c.link : undefined;
        return {
          ...c,
          shopUrl: validShop,
          link: validLink,
          isManual: false,
          dataSource: "benchmark" as const,
          provenance: {
            sourceName: "Salinan klien (bukan live terkini; perlu verifikasi ulang server)",
            verifiedAt: null,
            sourceUrl: validShop ?? validLink ?? null,
            verificationStatus: "unverified" as const,
          },
        };
      })
    : [];

  const hasRetainedClient = retainedFromClient.length > 0;
  const platformSpecificSamples =
    input.platform === "shopee" || input.platform === "tokopedia"
      ? params.niche.sampleCompetitors.filter((c) => c.platform.toLowerCase() === input.platform)
      : [];
  const benchmarkPool =
    platformSpecificSamples.length >= 4 ? platformSpecificSamples : params.niche.sampleCompetitors;

  const baseCompetitors: OnlineCompetitor[] = hasFreshLive
    ? params.liveCompetitors.map((c) => ({ ...c, dataSource: "live" as const }))
    : hasRetainedClient
      ? retainedFromClient
      : benchmarkPool.map((c) => ({ ...c, dataSource: "benchmark" as const }));

  const competitors: OnlineCompetitor[] = [...manual, ...baseCompetitors];
  const hasMarketSample = competitors.length > 0;

  const dataSource: OnlineAnalysisResult["dataSource"] = hasFreshLive
    ? manual.length > 0
      ? "hybrid"
      : "serpapi"
    : "benchmark";

  const verifiedCompetitorCount = competitors.filter(
    (c) =>
      (c.dataSource === "live" || c.dataSource === "benchmark") &&
      c.provenance?.verificationStatus === "verified",
  ).length;
  const illustrativeCompetitorCount = competitors.length - verifiedCompetitorCount;

  const sourceQuality: OnlineSourceQuality =
    hasFreshLive && manual.length > 0
      ? "mixed"
      : hasFreshLive
        ? "live-verified"
        : verifiedCompetitorCount > 0 && illustrativeCompetitorCount === 0
          ? "verified-benchmark"
          : verifiedCompetitorCount > 0 && illustrativeCompetitorCount > 0
            ? "mixed"
            : manual.length > 0 && !hasRetainedClient && params.niche.sampleCompetitors.length === 0
              ? "manual-only"
              : manual.length > 0
                ? "mixed"
                : competitors.length > 0
                  ? "illustrative-benchmark"
                  : "none";

  const measuredConfidence: OnlineMeasuredConfidence =
    competitors.length > 0 && illustrativeCompetitorCount === 0
      ? "measured"
      : verifiedCompetitorCount > 0 && illustrativeCompetitorCount > 0
        ? "partial"
        : competitors.length > 0
          ? "illustrative"
          : "none";

  const retrievedAt = hasFreshLive
    ? (params.retrievedAt ??
      params.liveCompetitors.find((c) => c.provenance?.verifiedAt)?.provenance?.verifiedAt ??
      null)
    : null;

  const marketplaceFeePct = computeMarketplaceFeePct(params.niche, input.platform);
  const marketplaceFeePerUnit = Math.round((input.plannedPrice * marketplaceFeePct) / 100);
  const adsCostPerUnit = Math.round((input.plannedPrice * input.adsPct) / 100);
  const netMarginPerUnit =
    input.plannedPrice -
    input.hppPerUnit -
    input.packingCostPerUnit -
    marketplaceFeePerUnit -
    adsCostPerUnit;
  const netMarginPct = Number(((netMarginPerUnit / input.plannedPrice) * 100).toFixed(1));

  const prices = competitors.map((c) => c.price).filter((p) => p > 0);
  const min = prices.length > 0 ? Math.min(...prices) : input.plannedPrice;
  const max = prices.length > 0 ? Math.max(...prices) : input.plannedPrice;
  const med = prices.length > 0 ? Math.round(median(prices)) : input.plannedPrice;
  const avg =
    prices.length > 0
      ? Math.round(prices.reduce((acc, p) => acc + p, 0) / prices.length)
      : input.plannedPrice;

  const priceRatio = med > 0 ? input.plannedPrice / med : 1;
  const position: PricePosition =
    priceRatio < 0.85 ? "di-bawah-pasar" : priceRatio <= 1.18 ? "kompetitif" : "premium";

  // 1. Margin health (0-100): >=35% net margin is strong (100), <=0% is 0
  const marginScore = Math.round(clamp((netMarginPct / 35) * 100, 0, 100));

  // 2. Price competitiveness vs market median (0-100): sweet spot 0.85x - 1.15x median
  const deviation = Math.abs(priceRatio - 1);
  const priceScore = hasMarketSample
    ? Math.round(clamp(100 - Math.max(0, deviation - 0.1) * 130, 20, 100))
    : null;

  // 3. Competition intensity (0-100): fewer ultra-dominant high-volume competitors = higher room
  const highVolumeCount = competitors.filter((c) => (c.monthlySold ?? 0) >= 2000).length;
  const avgRating =
    competitors.reduce((acc, c) => acc + (c.rating ?? 4.7), 0) / Math.max(competitors.length, 1);
  const competitionPenalty =
    highVolumeCount * 10 + Math.max(0, competitors.length - 5) * 2.5 + (avgRating >= 4.85 ? 8 : 0);
  const competitionScore = hasMarketSample
    ? Math.round(clamp(92 - competitionPenalty, 20, 95))
    : null;

  // 4. Niche demand trend score (from curated benchmark)
  const trendScore = Math.round(clamp(params.niche.trendScore, 0, 100));

  // Deterministic weighted score (0-100); suppressed to null when zero competitor samples exist
  const rawScore =
    priceScore !== null && competitionScore !== null
      ? marginScore * 0.35 + priceScore * 0.25 + competitionScore * 0.2 + trendScore * 0.2
      : null;
  const score =
    rawScore !== null
      ? Math.round(clamp(netMarginPerUnit <= 0 ? Math.min(rawScore, 28) : rawScore, 0, 100))
      : null;

  const label: OnlineScoreLabel | null =
    score === null
      ? null
      : score >= 60
        ? "Berpeluang"
        : score >= 40
          ? "Sedang"
          : "Ketat / Berisiko";

  return {
    id: randomUUID().slice(0, 12),
    businessIdea: input.businessIdea,
    nicheId: params.niche.id,
    nicheLabel: params.niche.label,
    platform: input.platform,
    dataSource,
    sourceQuality,
    measuredConfidence,
    verifiedCompetitorCount,
    illustrativeCompetitorCount,
    liveRequested: params.liveRequested ?? input.useLiveSerpApi,
    liveStatus: params.liveStatus ?? (hasFreshLive ? "ok" : "not-requested"),
    retrievedAt,
    diverifikasiPada: params.diverifikasiPada,
    plannedPrice: input.plannedPrice,
    hppPerUnit: input.hppPerUnit,
    packingCostPerUnit: input.packingCostPerUnit,
    adsPct: input.adsPct,
    marketplaceFeePct,
    marketplaceFeePerUnit,
    adsCostPerUnit,
    netMarginPerUnit,
    netMarginPct,
    priceStats: {
      min,
      median: med,
      avg,
      max,
      position,
    },
    hasMarketSample,
    score,
    label,
    breakdown: {
      marginScore,
      priceScore,
      competitionScore,
      trendScore,
    },
    competitors,
    permits: params.niche.permits,
    createdAt: new Date().toISOString(),
  };
}

export function computeOnlineBreakEven(rawInput: OnlineBepInput): OnlineBepResult {
  const input = OnlineBepInputSchema.parse(rawInput);

  const feePerUnit = (input.hargaJual * input.marketplaceFeePct) / 100;
  const adsPerUnit = (input.hargaJual * input.adsPct) / 100;
  const potonganPerUnit = Math.round(feePerUnit + adsPerUnit + input.packingCostPerUnit);
  const labaBersihPerUnit = Math.round(input.hargaJual - input.hppPerUnit - potonganPerUnit);

  const unitPerBulan = input.penjualanPerHari * input.hariBukaPerBulan;
  const omzetBulanan = Math.round(input.hargaJual * unitPerBulan);
  const biayaMarketplaceBulanan = Math.round((feePerUnit + adsPerUnit) * unitPerBulan);
  const labaBersihBulanan = Math.round(labaBersihPerUnit * unitPerBulan - input.biayaTetapBulanan);

  const unitImpasPerBulan =
    labaBersihPerUnit > 0 ? ceilWithPrecision(input.biayaTetapBulanan / labaBersihPerUnit) : null;
  const bepBulan =
    labaBersihBulanan > 0
      ? ceilWithPrecision((input.modalAwal / labaBersihBulanan) * 10) / 10
      : null;

  const status: OnlineBepResult["status"] =
    labaBersihBulanan > 0 ? "untung" : labaBersihBulanan === 0 ? "impas" : "rugi";

  return {
    potonganPerUnit,
    labaBersihPerUnit,
    unitPerBulan,
    omzetBulanan,
    biayaMarketplaceBulanan,
    labaBersihBulanan,
    unitImpasPerBulan,
    bepBulan,
    status,
  };
}
