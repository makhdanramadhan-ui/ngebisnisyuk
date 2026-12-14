import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { handleApiError } from "@/lib/api/http";
import { getSessionUser } from "@/lib/auth/server";
import {
  fetchOverpassPois,
  loadDemoSnapshot,
  OVERPASS_QUERY_VERSION,
  OverpassError,
} from "@/lib/osm";
import { isWithinIndonesia, loadCalibration, scoreLocation, type RawPoi } from "@/lib/scoring";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import { stripRawPois, type OsmMeta, type StoredScoresPayload } from "@/lib/supabase/reports";

const AnalyzeBodySchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  radiusKm: z.union([z.literal(0.5), z.literal(1), z.literal(2)]),
  address: z.string().trim().max(250).optional(),
  businessPlan: z
    .object({
      jenis: z.string().trim().max(100).optional(),
      modal: z.number().nonnegative().optional(),
      target: z.string().trim().max(100).optional(),
    })
    .optional(),
});

const CACHE_TTL_DAYS = 7;

function buildCacheKey(lat: number, lng: number, radiusKm: number): string {
  return `${OVERPASS_QUERY_VERSION}:${lat.toFixed(3)},${lng.toFixed(3)},${radiusKm}`;
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const body: unknown = await request.json();
    const input = AnalyzeBodySchema.parse(body);

    if (!isWithinIndonesia(input.lat, input.lng)) {
      return NextResponse.json({ error: "Lokasi di luar wilayah Indonesia" }, { status: 422 });
    }

    const supabase = getSupabaseAdmin();
    const cacheKey = buildCacheKey(input.lat, input.lng, input.radiusKm);
    const nowIso = new Date().toISOString();

    let pois: RawPoi[] = [];
    let dataSource: "cache" | "overpass" | "snapshot" = "overpass";
    let snapshotName: string | undefined;
    let osmMeta: OsmMeta = {
      dataSource: "overpass",
      snapshotName: null,
      fetchedAt: nowIso,
      expiresAt: null,
      isStale: false,
    };

    const { data: cached } = await supabase
      .from("overpass_cache")
      .select("payload, expires_at, created_at")
      .eq("key", cacheKey)
      .maybeSingle<{ payload: RawPoi[]; expires_at: string; created_at: string }>();
    const cachedPois = cached && Array.isArray(cached.payload) ? cached.payload : null;
    const cacheIsFresh = cached !== null && cached.expires_at > nowIso;

    if (cachedPois && cacheIsFresh) {
      pois = cachedPois;
      dataSource = "cache";
      osmMeta = {
        dataSource: "cache",
        snapshotName: null,
        fetchedAt: cached.created_at,
        expiresAt: cached.expires_at,
        isStale: false,
      };
    } else {
      try {
        const overpass = await fetchOverpassPois(input.lat, input.lng, input.radiusKm);
        pois = overpass.pois;
        dataSource = "overpass";

        const fetchedAt = new Date().toISOString();
        const expiresAt = new Date(Date.now() + CACHE_TTL_DAYS * 24 * 60 * 60 * 1000).toISOString();
        osmMeta = {
          dataSource: "overpass",
          snapshotName: null,
          fetchedAt,
          expiresAt,
          isStale: false,
        };

        await supabase.from("overpass_cache").upsert(
          {
            key: cacheKey,
            payload: pois,
            expires_at: expiresAt,
            created_at: fetchedAt,
          },
          { onConflict: "key" },
        );
      } catch (err) {
        if (!(err instanceof OverpassError)) {
          throw err;
        }

        const snapshot = cachedPois ? null : loadDemoSnapshot(input.lat, input.lng, input.radiusKm);
        if (cachedPois && cached) {
          pois = cachedPois;
          dataSource = "cache";
          osmMeta = {
            dataSource: "cache",
            snapshotName: null,
            fetchedAt: cached.created_at,
            expiresAt: cached.expires_at,
            isStale: true,
          };
        } else if (snapshot) {
          pois = snapshot.pois;
          dataSource = "snapshot";
          snapshotName = snapshot.snapshotName;
          osmMeta = {
            dataSource: "snapshot",
            snapshotName: snapshot.snapshotName,
            fetchedAt: nowIso,
            expiresAt: null,
            isStale: true,
          };
        } else {
          return NextResponse.json(
            {
              error: "Gagal mengambil data OpenStreetMap dan snapshot tidak tersedia",
              details: err.errors,
            },
            { status: 502 },
          );
        }
      }
    }

    const scores = scoreLocation({
      point: { lat: input.lat, lng: input.lng },
      radiusKm: input.radiusKm,
      pois,
      calibration: loadCalibration(),
    });

    const reportId = crypto.randomBytes(8).toString("hex");
    const storedScores: StoredScoresPayload = {
      ...scores,
      rawPois: pois,
    };

    const { user } = await getSessionUser();

    const { error: insertError } = await supabase.from("reports").insert({
      id: reportId,
      user_id: user?.id ?? null,
      lat: input.lat,
      lng: input.lng,
      radius_km: input.radiusKm,
      address: input.address ?? null,
      scores: storedScores,
      business_plan: input.businessPlan ?? null,
      ai_advice: null,
      osm_meta: osmMeta,
    });

    if (insertError) {
      throw new Error(`Failed to save report: ${insertError.message}`);
    }

    return NextResponse.json(
      {
        reportId,
        dataSource,
        snapshotName: snapshotName ?? null,
        osmMeta,
        scores: stripRawPois(storedScores),
      },
      { status: 201 },
    );
  } catch (error) {
    return handleApiError(error);
  }
}
