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
