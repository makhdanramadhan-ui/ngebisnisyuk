import type { OnlineCompetitor, OnlinePlatform } from "./types";

type SerpShoppingItem = {
  position?: number;
  title?: string;
  source?: string;
  extracted_price?: number;
  rating?: number;
  reviews?: number;
  link?: string;
  product_link?: string;
};

type CacheEntry = {
  expiresAt: number;
  items: OnlineCompetitor[];
};

const CACHE_TTL_MS = 1000 * 60 * 60 * 6; // 6 hours in-memory cache to protect free-tier quota
const shoppingCache = new Map<string, CacheEntry>();

function detectPlatform(source?: string): string {
  const lower = (source ?? "").toLowerCase();
  if (lower.includes("shopee")) return "Shopee";
  if (lower.includes("tokopedia")) return "Tokopedia";
  if (lower.includes("blibli")) return "Blibli";
  if (lower.includes("lazada")) return "Lazada";
  return source?.trim() || "Marketplace ID";
}

export function isSerpApiConfigured(): boolean {
  return Boolean(process.env.SERPAPI_API_KEY?.trim());
}

/**
 * Fetches live Indonesian e-commerce product prices via SerpAPI Google Shopping.
 * Gracefully returns [] when SERPAPI_API_KEY is not configured or request fails,
 * allowing automatic fallback to curated local benchmarks.
 */
export async function fetchSerpApiShopping(
  query: string,
  platform: OnlinePlatform,
): Promise<OnlineCompetitor[]> {
  const apiKey = process.env.SERPAPI_API_KEY?.trim();
  if (!apiKey) {
    return [];
  }

  const normalizedQuery = query.trim().toLowerCase();
  const cacheKey = `${platform}:${normalizedQuery}`;
  const cached = shoppingCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.items;
  }

  const platformHint =
    platform === "shopee" ? " shopee" : platform === "tokopedia" ? " tokopedia" : "";

  const url = new URL("https://serpapi.com/search.json");
  url.searchParams.set("engine", "google_shopping");
  url.searchParams.set("q", `${query.trim()}${platformHint}`);
  url.searchParams.set("gl", "id");
  url.searchParams.set("hl", "id");
  url.searchParams.set("num", "10");
  url.searchParams.set("api_key", apiKey);

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 7000);
    const res = await fetch(url.toString(), {
      signal: controller.signal,
      cache: "no-store",
    });
    clearTimeout(timeout);

    if (!res.ok) {
      return [];
    }

    const json = (await res.json()) as { shopping_results?: SerpShoppingItem[] };
    const results = Array.isArray(json.shopping_results) ? json.shopping_results : [];

    const normalized: OnlineCompetitor[] = results
      .filter((item) => typeof item.extracted_price === "number" && item.extracted_price > 0)
      .slice(0, 8)
      .map((item, idx) => {
        const itemLink = item.link ?? item.product_link;
        return {
          id: `serp-${idx}-${Date.now()}`,
          name: (item.title ?? query).slice(0, 140),
          shopName: (item.source ?? "Toko Online").slice(0, 80),
          platform: detectPlatform(item.source),
          price: Math.round(item.extracted_price as number),
          monthlySold: null,
          reviewCount: typeof item.reviews === "number" ? item.reviews : null,
          rating: typeof item.rating === "number" ? Number(item.rating.toFixed(1)) : null,
          link: itemLink,
          isManual: false,
          dataSource: "live" as const,
          provenance: {
            sourceName: "SerpAPI Google Shopping",
            verifiedAt: new Date().toISOString().slice(0, 10),
            sourceUrl: itemLink ?? null,
            verificationStatus: itemLink ? ("verified" as const) : ("unverified" as const),
          },
        };
      });

    if (normalized.length > 0) {
      shoppingCache.set(cacheKey, {
        expiresAt: Date.now() + CACHE_TTL_MS,
        items: normalized,
      });
    }

    return normalized;
  } catch {
    return [];
  }
}
