import crypto from "node:crypto";
import type { AiAdvice, BusinessPlanInput } from "@/lib/ai/advisor";
import {
  loadCalibration,
  scoreLocation,
  type BusinessCategory,
  type ManualCompetitorInput,
  type RawPoi,
  type ScoringResult,
} from "@/lib/scoring";
import { getSupabaseAdmin } from "./server";

export type OsmMeta = {
  dataSource: "cache" | "overpass" | "snapshot";
  snapshotName: string | null;
  fetchedAt: string;
  expiresAt: string | null;
  isStale: boolean;
};

export type StoredScoresPayload = ScoringResult & {
  rawPois?: RawPoi[];
};

export type ReportRow = {
  id: string;
  user_id?: string | null;
  title?: string | null;
  is_favorite?: boolean;
  is_archived?: boolean;
  source_report_id?: string | null;
  extras?: Record<string, unknown> | null;
  osm_meta?: OsmMeta | null;
  lat: number;
  lng: number;
  radius_km: number;
  address: string | null;
  scores: StoredScoresPayload;
  business_plan: BusinessPlanInput | null;
  ai_advice: AiAdvice | null;
  created_at: string;
  updated_at?: string;
};

export type UserReportSummaryRow = {
  id: string;
  title?: string | null;
  is_favorite?: boolean;
  is_archived?: boolean;
  source_report_id?: string | null;
  osm_meta?: OsmMeta | null;
  address: string | null;
  lat: number;
  lng: number;
  radius_km: number;
  business_plan: BusinessPlanInput | null;
  scores: {
    categories?: Array<{ score?: number | null }>;
    confidence?: { level?: "Tinggi" | "Sedang" | "Rendah" };
  } | null;
  created_at: string;
  updated_at?: string;
};

export type ReportAccessOutcome = "ok" | "unauthorized" | "forbidden";

export function checkReportAccess(
  report: Pick<ReportRow, "user_id">,
  sessionUserId: string | null,
): ReportAccessOutcome {
  if (!report.user_id) {
    return "ok";
  }
  if (!sessionUserId) {
    return "unauthorized";
  }
  if (report.user_id !== sessionUserId) {
    return "forbidden";
  }
  return "ok";
}

export function toUserReportSummary(row: UserReportSummaryRow) {
  const numericScores = (row.scores?.categories ?? [])
    .map((c) => c.score)
    .filter((s): s is number => typeof s === "number" && Number.isFinite(s));
  const topScore = numericScores.length > 0 ? Math.max(...numericScores) : null;

  return {
    id: row.id,
    title: row.title ?? null,
    address: row.address,
    lat: row.lat,
    lng: row.lng,
    radiusKm: row.radius_km,
    jenis: row.business_plan?.jenis ?? null,
    topScore,
    confidenceLevel: row.scores?.confidence?.level ?? "Sedang",
    isFavorite: Boolean(row.is_favorite),
    isArchived: Boolean(row.is_archived),
    sourceReportId: row.source_report_id ?? null,
    osmMeta: row.osm_meta ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at ?? row.created_at,
  };
}

export async function listReportsForUser(
  userId: string,
  options: { includeArchived?: boolean } = {},
) {
  const supabase = getSupabaseAdmin();
  let query = supabase
    .from("reports")
    .select(
      "id, title, is_favorite, is_archived, source_report_id, osm_meta, address, lat, lng, radius_km, business_plan, scores, created_at, updated_at",
    )
    .eq("user_id", userId);

  if (!options.includeArchived) {
    query = query.eq("is_archived", false);
  }

  const { data, error } = await query
    .order("is_favorite", { ascending: false })
    .order("updated_at", { ascending: false })
    .limit(50)
    .returns<UserReportSummaryRow[]>();

  if (error) {
    throw new Error(`Failed to fetch user reports: ${error.message}`);
  }

  return (data ?? []).map(toUserReportSummary);
}

export async function updateReportForUser(
  reportId: string,
  userId: string,
  patch: {
    title?: string | null;
    isFavorite?: boolean;
    isArchived?: boolean;
    extras?: Record<string, unknown>;
  },
): Promise<{ status: "updated"; report: ReportRow } | { status: "not_found" | "forbidden" }> {
  const supabase = getSupabaseAdmin();
  const { data: existing, error: fetchError } = await supabase
    .from("reports")
    .select("*")
    .eq("id", reportId)
    .maybeSingle<ReportRow>();

  if (fetchError) {
    throw new Error(`Failed to fetch report for update: ${fetchError.message}`);
  }
  if (!existing) {
    return { status: "not_found" };
  }
  if (existing.user_id !== userId) {
    return { status: "forbidden" };
  }

  const updates: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };
  if (patch.title !== undefined) updates.title = patch.title;
  if (patch.isFavorite !== undefined) updates.is_favorite = patch.isFavorite;
  if (patch.isArchived !== undefined) updates.is_archived = patch.isArchived;
  if (patch.extras !== undefined) {
    updates.extras = {
      ...(existing.extras ?? {}),
      ...patch.extras,
    };
  }

  const { data: updated, error: updateError } = await supabase
    .from("reports")
    .update(updates)
    .eq("id", reportId)
    .eq("user_id", userId)
    .select("*")
    .single<ReportRow>();

  if (updateError || !updated) {
    throw new Error(`Failed to update report: ${updateError?.message ?? "unknown"}`);
  }

  return { status: "updated", report: updated };
}

export async function duplicateReportForUser(
  reportId: string,
  userId: string,
): Promise<{ status: "duplicated"; report: ReportRow } | { status: "not_found" | "forbidden" }> {
  const existingData = await getReportWithCompetitors(reportId);
  if (!existingData) {
    return { status: "not_found" };
  }
  if (existingData.report.user_id !== userId) {
    return { status: "forbidden" };
  }

  const { report, manualCompetitors } = existingData;
  const newId = crypto.randomBytes(8).toString("hex");
  const baseTitle = report.title?.trim() || report.address || "Analisis Lokasi";
  const nowIso = new Date().toISOString();

  const supabase = getSupabaseAdmin();
  const { data: inserted, error: insertError } = await supabase
    .from("reports")
    .insert({
      id: newId,
      user_id: userId,
      title: `${baseTitle} (Salinan)`.slice(0, 140),
      is_favorite: false,
      is_archived: false,
      source_report_id: report.id,
      extras: report.extras ?? {},
      osm_meta: report.osm_meta ?? null,
      lat: report.lat,
      lng: report.lng,
      radius_km: report.radius_km,
      address: report.address,
      scores: report.scores,
      business_plan: report.business_plan,
      ai_advice: report.ai_advice,
      created_at: nowIso,
      updated_at: nowIso,
    })
    .select("*")
    .single<ReportRow>();

  if (insertError || !inserted) {
    throw new Error(`Failed to duplicate report: ${insertError?.message ?? "unknown"}`);
  }

  if (manualCompetitors.length > 0) {
    const { error: compError } = await supabase.from("manual_competitors").insert(
      manualCompetitors.map((c) => ({
        report_id: newId,
        category: c.category,
        lat: c.lat,
        lng: c.lng,
        name: c.name,
      })),
    );
    if (compError) {
      throw new Error(`Failed to duplicate manual competitors: ${compError.message}`);
    }
  }

  return { status: "duplicated", report: inserted };
}

export async function deleteReportForUser(
  reportId: string,
  userId: string,
): Promise<"deleted" | "not_found" | "forbidden"> {
  const supabase = getSupabaseAdmin();
  const { data: existing, error: fetchError } = await supabase
    .from("reports")
    .select("id, user_id")
    .eq("id", reportId)
    .maybeSingle<{ id: string; user_id: string | null }>();

  if (fetchError) {
    throw new Error(`Failed to fetch report for deletion: ${fetchError.message}`);
  }
  if (!existing) {
    return "not_found";
  }
  if (existing.user_id !== userId) {
    return "forbidden";
  }

  const { error: deleteError } = await supabase
    .from("reports")
    .delete()
    .eq("id", reportId)
    .eq("user_id", userId);

  if (deleteError) {
    throw new Error(`Failed to delete report: ${deleteError.message}`);
  }

  return "deleted";
}

export type ManualCompetitorRow = {
  id: string;
  report_id: string;
  category: BusinessCategory;
  lat: number;
  lng: number;
  name: string;
  created_at: string;
};

export function stripRawPois(scores: StoredScoresPayload): ScoringResult {
  const { rawPois: _omitted, ...publicScores } = scores;
  void _omitted;
  return publicScores;
}

export async function getReportWithCompetitors(reportId: string): Promise<{
  report: ReportRow;
  manualCompetitors: ManualCompetitorRow[];
} | null> {
  const supabase = getSupabaseAdmin();

  const { data: report, error: reportError } = await supabase
    .from("reports")
    .select("*")
    .eq("id", reportId)
    .maybeSingle<ReportRow>();

  if (reportError) {
    throw new Error(`Failed to fetch report: ${reportError.message}`);
  }
  if (!report) {
    return null;
  }

  const { data: competitors, error: compError } = await supabase
    .from("manual_competitors")
    .select("*")
    .eq("report_id", reportId)
    .order("created_at", { ascending: true })
    .returns<ManualCompetitorRow[]>();

  if (compError) {
    throw new Error(`Failed to fetch manual competitors: ${compError.message}`);
  }

  return {
    report,
    manualCompetitors: competitors ?? [],
  };
}

export async function rescoreAndSaveReport(
  report: ReportRow,
  manualCompetitors: ManualCompetitorRow[],
): Promise<ScoringResult> {
  const supabase = getSupabaseAdmin();
  const rawPois = report.scores.rawPois ?? [];
  const manualInputs: ManualCompetitorInput[] = manualCompetitors.map((c) => ({
    id: c.id,
    category: c.category,
    lat: c.lat,
    lng: c.lng,
    name: c.name,
  }));

  const updatedScores = scoreLocation({
    point: { lat: report.lat, lng: report.lng },
    radiusKm: report.radius_km,
    pois: rawPois,
    manualCompetitors: manualInputs,
    calibration: loadCalibration(),
  });

  const storedPayload: StoredScoresPayload = {
    ...updatedScores,
    rawPois,
  };

  const { error } = await supabase
    .from("reports")
    .update({
      scores: storedPayload,
      ai_advice: null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", report.id);

  if (error) {
    throw new Error(`Failed to update report scores: ${error.message}`);
  }

  return updatedScores;
}
