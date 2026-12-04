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

export type StoredScoresPayload = ScoringResult & {
  rawPois?: RawPoi[];
};

export type ReportRow = {
  id: string;
  lat: number;
  lng: number;
  radius_km: number;
  address: string | null;
  scores: StoredScoresPayload;
  business_plan: BusinessPlanInput | null;
  ai_advice: AiAdvice | null;
  created_at: string;
};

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
    })
    .eq("id", report.id);

  if (error) {
    throw new Error(`Failed to update report scores: ${error.message}`);
  }

  return updatedScores;
}
