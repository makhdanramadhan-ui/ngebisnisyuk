import { createHash } from "node:crypto";
import { BUSINESS_OSM_TAGS, DEMAND_OSM_TAGS, type OsmTagRule, type RawPoi } from "@/lib/scoring";

export const OVERPASS_ENDPOINTS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.openstreetmap.fr/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
  "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
] as const;

export type OverpassElement = {
  type: "node" | "way" | "relation";
  id: number;
  lat?: number;
  lon?: number;
  center?: {
    lat: number;
    lon: number;
  };
  tags?: Record<string, string>;
};

export type OverpassResponse = {
  elements?: OverpassElement[];
  remark?: string;
};

const PER_SERVER_TIMEOUT_MS = 30000;
const HEDGE_DELAY_MS = 4000;
const USER_AGENT = "Ngebisnisyuk/1.0 (https://github.com/makhdanramadhan-ui/ngebisnisyuk)";

function buildTagSelectors(rules: readonly OsmTagRule[]): string[] {
  const valuesByKey = new Map<string, Set<string> | "*">();

  for (const rule of rules) {
    const existing = valuesByKey.get(rule.key);
    if (rule.values === "*" || existing === "*") {
      valuesByKey.set(rule.key, "*");
      continue;
    }
    const values = existing ?? new Set<string>();
    rule.values.forEach((value) => values.add(value));
    valuesByKey.set(rule.key, values);
  }

  return [...valuesByKey].map(([key, values]) =>
    values === "*" ? `["${key}"]` : `["${key}"~"^(${[...values].sort().join("|")})$"]`,
  );
}

const TAG_SELECTORS = buildTagSelectors([
  ...Object.values(BUSINESS_OSM_TAGS).flat(),
  ...Object.values(DEMAND_OSM_TAGS).flat(),
]);

export const OVERPASS_QUERY_VERSION = createHash("sha1")
  .update(TAG_SELECTORS.join("\n"))
  .digest("hex")
  .slice(0, 8);

export function buildOverpassQuery(lat: number, lng: number, radiusKm: number): string {
  const around = `(around:${Math.round(radiusKm * 1000)},${lat},${lng})`;
  const statements = TAG_SELECTORS.map((selector) => `  nwr${selector}${around};`).join("\n");

  return `[out:json][timeout:25];\n(\n${statements}\n);\nout center;`;
}

export function parseOverpassElements(elements: OverpassElement[]): RawPoi[] {
  const pois: RawPoi[] = [];

  for (const el of elements) {
    const lat = el.type === "node" ? el.lat : el.center?.lat;
    const lng = el.type === "node" ? el.lon : el.center?.lon;
    if (typeof lat !== "number" || typeof lng !== "number" || !el.tags) {
      continue;
    }

    pois.push({
      id: `${el.type}/${el.id}`,
      name: el.tags.name ?? null,
      lat,
      lng,
      tags: el.tags,
    });
  }

  return pois;
}

export class OverpassError extends Error {
  constructor(
    message: string,
    public readonly errors: string[],
  ) {
    super(message);
    this.name = "OverpassError";
  }
}

async function queryEndpoint(
  endpoint: string,
  body: string,
  signal: AbortSignal,
): Promise<OverpassElement[]> {
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8",
      "User-Agent": USER_AGENT,
    },
    body,
    signal,
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  const data = (await response.json()) as OverpassResponse;
  if (data.remark?.includes("error")) {
    throw new Error(data.remark);
  }
  if (!Array.isArray(data.elements)) {
    throw new Error("Response has no elements");
  }

  return data.elements;
}

export type OverpassResult = {
  elements: OverpassElement[];
  pois: RawPoi[];
  endpoint: string;
};

export function fetchOverpassPois(
  lat: number,
  lng: number,
  radiusKm: number,
): Promise<OverpassResult> {
  const body = `data=${encodeURIComponent(buildOverpassQuery(lat, lng, radiusKm))}`;
  const cancel = new AbortController();
  const errors: string[] = [];
  const { promise, resolve, reject } = Promise.withResolvers<OverpassResult>();
  let started = 0;
  let failed = 0;
  let settled = false;
  let hedgeTimer: ReturnType<typeof setTimeout> | undefined;

  const finish = () => {
    settled = true;
    clearTimeout(hedgeTimer);
    cancel.abort();
  };

  const startNext = () => {
    clearTimeout(hedgeTimer);
    if (settled || started === OVERPASS_ENDPOINTS.length) {
      return;
    }

    const endpoint = OVERPASS_ENDPOINTS[started++];
    const signal = AbortSignal.any([cancel.signal, AbortSignal.timeout(PER_SERVER_TIMEOUT_MS)]);

    queryEndpoint(endpoint, body, signal).then(
      (elements) => {
        if (settled) return;
        finish();
        resolve({ elements, pois: parseOverpassElements(elements), endpoint });
      },
      (error: unknown) => {
        if (settled) return;
        errors.push(`${endpoint}: ${error instanceof Error ? error.message : String(error)}`);
        if (++failed === OVERPASS_ENDPOINTS.length) {
          finish();
          reject(new OverpassError("All Overpass endpoints failed", errors));
          return;
        }
        startNext();
      },
    );

    hedgeTimer = setTimeout(startNext, HEDGE_DELAY_MS);
  };

  startNext();
  return promise;
}
