import type { OnlineCompetitor, OnlinePlatform } from "./types";
import { classifyCompetitorUrl, isSafeHttpUrl } from "./urls";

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
  retrievedAt: string;
  items: OnlineCompetitor[];
};

export type SerpApiFetchResult = {
  items: OnlineCompetitor[];
  status: "ok" | "unconfigured" | "empty" | "error";
  retrievedAt: string;
  cached: boolean;
};

const CACHE_TTL_MS = 1000 * 60 * 60 * 6;
const shoppingCache = new Map<string, CacheEntry>();

function detectPlatform(source?: string, link?: string): string {
  const lower = `${source ?? ""} ${link ?? ""}`.toLowerCase();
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
export async function fetchSerpApiShoppingWithMeta(
  query: string,
  platform: OnlinePlatform,
): Promise<SerpApiFetchResult> {
  const apiKey = process.env.SERPAPI_API_KEY?.trim();
  const nowIso = new Date().toISOString();
  if (!apiKey) {
    return { items: [], status: "unconfigured", retrievedAt: nowIso, cached: false };
  }

  const normalizedQuery = query.trim().toLowerCase();
  const cacheKey = `${platform}:${normalizedQuery}`;
  const cached = shoppingCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return {
      items: cached.items,
      status: cached.items.length > 0 ? "ok" : "empty",
      retrievedAt: cached.retrievedAt,
      cached: true,
    };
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
      return { items: [], status: "error", retrievedAt: nowIso, cached: false };
    }

    const json = (await res.json()) as {
      error?: string;
      shopping_results?: SerpShoppingItem[];
    };
    if (json.error) {
      return { items: [], status: "error", retrievedAt: nowIso, cached: false };
    }

    const results = Array.isArray(json.shopping_results) ? json.shopping_results : [];
    const retrievedAt = new Date().toISOString();

    const normalized: OnlineCompetitor[] = results
      .filter((item) => typeof item.extracted_price === "number" && item.extracted_price > 0)
      .slice(0, 8)
      .map((item, idx) => {
        const candidateLink = [item.link, item.product_link].find(
          (candidate): candidate is string =>
            typeof candidate === "string" && isSafeHttpUrl(candidate),
        );
        const detectedPlatform = detectPlatform(item.source, candidateLink);
        const urlKind = classifyCompetitorUrl(candidateLink, detectedPlatform);
        const directShopUrl = urlKind === "shop" ? candidateLink : undefined;
        const sourceName =
          urlKind === "aggregator"
            ? "SerpAPI Google Shopping (aggregator)"
            : "SerpAPI Google Shopping";

        return {
          id: `serp-${idx}-${Date.now()}`,
          name: (item.title ?? query).slice(0, 140),
          shopName: (item.source?.trim() || "Merchant Marketplace").slice(0, 80),
          platform: detectedPlatform,
          price: Math.round(item.extracted_price as number),
          monthlySold: null,
          reviewCount:
            typeof item.reviews === "number" && item.reviews >= 0 ? Math.round(item.reviews) : null,
          rating:
            typeof item.rating === "number" && item.rating >= 0 && item.rating <= 5
              ? Number(item.rating.toFixed(1))
              : null,
          link: candidateLink,
          shopUrl: directShopUrl,
          isManual: false,
          dataSource: "live" as const,
          provenance: {
            sourceName,
            verifiedAt: retrievedAt,
            sourceUrl: candidateLink ?? null,
            verificationStatus: candidateLink ? ("verified" as const) : ("unverified" as const),
          },
        };
      });

    if (normalized.length > 0) {
      shoppingCache.set(cacheKey, {
        expiresAt: Date.now() + CACHE_TTL_MS,
        retrievedAt,
        items: normalized,
      });
    }

    return {
      items: normalized,
      status: normalized.length > 0 ? "ok" : "empty",
      retrievedAt,
      cached: false,
    };
  } catch {
    return { items: [], status: "error", retrievedAt: nowIso, cached: false };
  }
}

export async function fetchSerpApiShopping(
  query: string,
  platform: OnlinePlatform,
): Promise<OnlineCompetitor[]> {
  const result = await fetchSerpApiShoppingWithMeta(query, platform);
  return result.items;
}
