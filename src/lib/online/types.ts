import { z } from "zod";

export const ONLINE_PLATFORMS = ["shopee", "tokopedia", "keduanya"] as const;
export type OnlinePlatform = (typeof ONLINE_PLATFORMS)[number];

const NON_SHOP_SEGMENTS = new Set([
  "search",
  "find",
  "cari",
  "product",
  "p",
  "cart",
  "checkout",
  "buyer",
  "user",
  "mall",
  "flash_sale",
  "daily_discover",
  "discovery",
  "promo",
  "official-store",
  "tokopedia-play",
  "kategori",
  "category",
  "blog",
  "help",
]);

export function isSafeHttpUrl(value: string): boolean {
  if (!URL.canParse(value)) return false;
  const url = new URL(value);
  return (url.protocol === "https:" || url.protocol === "http:") && !url.username && !url.password;
}

export function isShopUrl(value: string, platform: string): boolean {
  if (!isSafeHttpUrl(value)) return false;
  const url = new URL(value);
  const domain =
    platform === "Shopee" ? "shopee.co.id" : platform === "Tokopedia" ? "tokopedia.com" : null;
  if (
    domain === null ||
    url.protocol !== "https:" ||
    Boolean(url.port) ||
    (url.hostname !== domain && url.hostname !== `www.${domain}`)
  ) {
    return false;
  }

  const segments = url.pathname.split("/").filter(Boolean);
  if (segments.length === 0) return false;
  const first = segments[0].toLowerCase();
  if (NON_SHOP_SEGMENTS.has(first)) {
    if (domain === "shopee.co.id" && first === "shop" && segments.length === 2) {
      return true;
    }
    return false;
  }

  if (domain === "shopee.co.id") {
    if (first === "shop" && segments.length === 2) {
      return /^\d+$/.test(segments[1]);
    }
    return segments.length === 1 && !/-i\.\d+\.\d+$/i.test(segments[0]);
  }

  return segments.length === 1;
}

function isHostOrSubdomain(host: string, domain: string): boolean {
  return host === domain || host.endsWith(`.${domain}`);
}

export type CompetitorUrlKind = "shop" | "product" | "aggregator" | "search" | "none";

export function classifyCompetitorUrl(
  value: string | null | undefined,
  platform: string,
): CompetitorUrlKind {
  if (!value || !isSafeHttpUrl(value)) return "none";
  if (isShopUrl(value, platform)) return "shop";
  const url = new URL(value);
  const host = url.hostname.toLowerCase();
  const path = url.pathname.toLowerCase();
  if (isHostOrSubdomain(host, "google.com") || isHostOrSubdomain(host, "google.co.id")) {
    return "aggregator";
  }
  const firstSeg = path.split("/").filter(Boolean)[0] ?? "";
  if (firstSeg === "search" || firstSeg === "find" || firstSeg === "cari") {
    return "search";
  }
  if (
    ["shopee.co.id", "tokopedia.com", "blibli.com", "lazada.co.id"].some((domain) =>
      isHostOrSubdomain(host, domain),
    )
  ) {
    return "product";
  }
  return "aggregator";
}

export const COMPETITOR_DATA_SOURCES = ["benchmark", "live", "manual"] as const;
export type CompetitorDataSource = (typeof COMPETITOR_DATA_SOURCES)[number];

export const CompetitorProvenanceSchema = z.object({
  sourceName: z.string().trim().min(1).max(120),
  verifiedAt: z.string().trim().min(1).max(40).nullable(),
  sourceUrl: z.url({ protocol: /^https?$/ }).nullable(),
  verificationStatus: z.enum(["verified", "unverified"]),
});

export type CompetitorProvenance = z.infer<typeof CompetitorProvenanceSchema>;

export const OnlineCompetitorSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().trim().min(1).max(160),
    shopName: z.string().trim().min(1).max(100),
    platform: z.string().trim().min(1).max(40),
    price: z.number().finite().positive(),
    monthlySold: z.number().finite().nonnegative().nullable().optional(),
    reviewCount: z.number().finite().nonnegative().nullable().optional(),
    rating: z.number().finite().min(0).max(5).nullable().optional(),
    link: z.url({ protocol: /^https?$/ }).optional(),
    shopUrl: z.string().trim().max(2048).optional(),
    isManual: z.boolean().default(false),
    dataSource: z.enum(COMPETITOR_DATA_SOURCES).optional(),
    provenance: CompetitorProvenanceSchema.optional(),
  })
  .refine((item) => item.shopUrl === undefined || isShopUrl(item.shopUrl, item.platform), {
    path: ["shopUrl"],
    message: "Gunakan URL HTTPS toko sesuai marketplace yang dipilih.",
  });

export type OnlineCompetitor = z.infer<typeof OnlineCompetitorSchema>;

export const OnlineAnalyzeInputSchema = z.object({
  businessIdea: z
    .string()
    .trim()
    .min(2, "Tulis jenis usaha atau produk minimal 2 karakter")
    .max(120, "Maksimal 120 karakter"),
  nicheId: z.string().trim().min(1),
  platform: z.enum(ONLINE_PLATFORMS).default("keduanya"),
  plannedPrice: z.number().finite().positive("Harga jual harus lebih dari 0"),
  hppPerUnit: z.number().finite().nonnegative("HPP tidak boleh negatif"),
  packingCostPerUnit: z.number().finite().nonnegative().default(2500),
  adsPct: z.number().finite().min(0).max(60).default(5),
  useLiveSerpApi: z.boolean().default(false),
  manualCompetitors: z.array(OnlineCompetitorSchema).max(20).optional(),
  preservedLiveCompetitors: z.array(OnlineCompetitorSchema).max(20).optional(),
});

export type OnlineAnalyzeInput = z.input<typeof OnlineAnalyzeInputSchema>;

export type OnlinePermitItem = {
  nama: string;
  instansi: string;
  wajib: boolean;
  keterangan: string;
  sumber: string;
};

export type OnlineNicheBenchmark = {
  id: string;
  label: string;
  contohProduk: string;
  trendScore: number;
  feePct: { shopee: number; tokopedia: number };
  permits: OnlinePermitItem[];
  sampleCompetitors: OnlineCompetitor[];
};

export type OnlineBenchmarksFile = {
  diverifikasiPada: string;
  sumberTarif: string;
  niches: OnlineNicheBenchmark[];
};

export type OnlineScoreLabel = "Berpeluang" | "Sedang" | "Ketat / Berisiko";
export type PricePosition = "di-bawah-pasar" | "kompetitif" | "premium";
export type OnlineLiveStatus =
  "ok" | "unconfigured" | "quota-exceeded" | "empty" | "error" | "not-requested";
export type OnlineSourceQuality =
  | "live-verified"
  | "verified-benchmark"
  | "manual-only"
  | "mixed"
  | "illustrative-benchmark"
  | "none";
export type OnlineMeasuredConfidence = "measured" | "partial" | "illustrative" | "none";

export type OnlineAnalysisResult = {
  id: string;
  businessIdea: string;
  nicheId: string;
  nicheLabel: string;
  platform: OnlinePlatform;
  dataSource: "serpapi" | "hybrid" | "benchmark";
  sourceQuality?: OnlineSourceQuality;
  measuredConfidence?: OnlineMeasuredConfidence;
  verifiedCompetitorCount?: number;
  illustrativeCompetitorCount?: number;
  liveRequested?: boolean;
  liveStatus?: OnlineLiveStatus;
  retrievedAt?: string | null;
  diverifikasiPada: string;
  plannedPrice: number;
  hppPerUnit: number;
  packingCostPerUnit: number;
  adsPct: number;
  marketplaceFeePct: number;
  marketplaceFeePerUnit: number;
  adsCostPerUnit: number;
  netMarginPerUnit: number;
  netMarginPct: number;
  priceStats: {
    min: number;
    median: number;
    avg: number;
    max: number;
    position: PricePosition;
  };
  hasMarketSample?: boolean;
  score: number | null;
  label: OnlineScoreLabel | null;
  breakdown: {
    marginScore: number;
    priceScore: number | null;
    competitionScore: number | null;
    trendScore: number;
  };
  competitors: OnlineCompetitor[];
  permits: OnlinePermitItem[];
  createdAt: string;
};

export const OnlineBepInputSchema = z.object({
  modalAwal: z.number().finite().positive("Modal awal harus lebih dari 0"),
  hargaJual: z.number().finite().positive("Harga jual harus lebih dari 0"),
  hppPerUnit: z.number().finite().nonnegative("HPP tidak boleh negatif"),
  packingCostPerUnit: z.number().finite().nonnegative().default(0),
  marketplaceFeePct: z.number().finite().min(0).max(50),
  adsPct: z.number().finite().min(0).max(60).default(0),
  biayaTetapBulanan: z.number().finite().nonnegative("Biaya bulanan tidak boleh negatif"),
  penjualanPerHari: z.number().finite().nonnegative("Target penjualan tidak boleh negatif"),
  hariBukaPerBulan: z.number().finite().int().min(1).max(31).default(30),
});

export type OnlineBepInput = z.input<typeof OnlineBepInputSchema>;

export type OnlineBepResult = {
  potonganPerUnit: number;
  labaBersihPerUnit: number;
  unitPerBulan: number;
  omzetBulanan: number;
  biayaMarketplaceBulanan: number;
  labaBersihBulanan: number;
  unitImpasPerBulan: number | null;
  bepBulan: number | null;
  status: "untung" | "impas" | "rugi";
};
