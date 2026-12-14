import crypto from "node:crypto";
import type { AiAdvice, BusinessPlanInput } from "@/lib/ai/advisor";
import type { OnlineAnalysisResult } from "@/lib/online/types";
import type { ScoringResult } from "@/lib/scoring";
import { getOnlinePlanForUser } from "./onlinePlans";
import { getReportWithCompetitors, stripRawPois, type OsmMeta } from "./reports";
import { getSupabaseAdmin } from "./server";

export type SharePlanType = "offline" | "online";

export type OfflineShareSnapshot = {
  planType: "offline";
  sourceId: string;
  title: string | null;
  address: string | null;
  lat: number;
  lng: number;
  radiusKm: number;
  scores: ScoringResult;
  businessPlan: BusinessPlanInput | null;
  aiAdvice: AiAdvice | null;
  manualCompetitors: Array<{
    id: string;
    category: string;
    lat: number;
    lng: number;
    name: string;
  }>;
  osmMeta: OsmMeta | null;
  createdAt: string;
};

export type OnlineShareSnapshot = {
  planType: "online";
  sourceId: string;
  title: string | null;
  analysis: OnlineAnalysisResult;
  adviceSummary: {
    advice: AiAdvice;
    updatedAt: string;
  } | null;
  createdAt: string;
};

function sanitizeOnlineAdvice(extras: Record<string, unknown> | null | undefined): OnlineShareSnapshot["adviceSummary"] {
  const raw = extras?.advice as { advice?: AiAdvice; updatedAt?: string } | undefined;
  if (!raw || typeof raw !== "object" || !raw.advice) {
    return null;
  }
  return {
    advice: raw.advice,
    updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : "",
  };
}

export type ShareSnapshotPayload = OfflineShareSnapshot | OnlineShareSnapshot;

export type ReportShareRow = {
  token: string;
  plan_type: SharePlanType;
  source_id: string;
  owner_id: string;
  snapshot_payload: ShareSnapshotPayload;
  created_at: string;
  revoked_at: string | null;
};

export type PublicShareRecord = {
  token: string;
  planType: SharePlanType;
  sourceId: string;
  snapshot: ShareSnapshotPayload;
  createdAt: string;
};

export type OwnerShareSummary = {
  token: string;
  planType: SharePlanType;
  sourceId: string;
  createdAt: string;
  revokedAt: string | null;
};

export async function createShareSnapshotForUser(
  userId: string,
  planType: SharePlanType,
  sourceId: string,
): Promise<
  | { status: "created"; share: OwnerShareSummary }
  | { status: "not_found" | "forbidden" }
> {
  let snapshot: ShareSnapshotPayload;

  if (planType === "offline") {
    const data = await getReportWithCompetitors(sourceId);
    if (!data) {
      return { status: "not_found" };
    }
    if (data.report.user_id !== userId) {
      return { status: "forbidden" };
    }

    snapshot = {
      planType: "offline",
      sourceId: data.report.id,
      title: data.report.title ?? null,
      address: data.report.address,
      lat: data.report.lat,
      lng: data.report.lng,
      radiusKm: data.report.radius_km,
      scores: stripRawPois(data.report.scores),
      businessPlan: data.report.business_plan,
      aiAdvice: data.report.ai_advice,
      manualCompetitors: data.manualCompetitors.map((c) => ({
        id: c.id,
        category: c.category,
        lat: c.lat,
        lng: c.lng,
        name: c.name,
      })),
      osmMeta: data.report.osm_meta ?? null,
      createdAt: data.report.created_at,
    };
  } else {
    const outcome = await getOnlinePlanForUser(sourceId, userId);
    if (outcome.status !== "ok") {
      return { status: outcome.status };
    }
    const plan = outcome.plan;
    snapshot = {
      planType: "online",
      sourceId: plan.id,
      title: plan.title,
      analysis: {
        ...plan.analysis,
        competitors: plan.analysis.competitors.map((comp) => ({
          id: comp.id,
          name: comp.name,
          shopName: comp.shopName,
          platform: comp.platform,
          price: comp.price,
          monthlySold: comp.monthlySold ?? null,
          reviewCount: comp.reviewCount ?? null,
          rating: comp.rating ?? null,
          isManual: comp.isManual,
          dataSource: comp.dataSource,
          provenance: comp.provenance,
        })),
      },
      adviceSummary: sanitizeOnlineAdvice(plan.extras),
      createdAt: plan.created_at,
    };
  }

  const token = crypto.randomBytes(12).toString("base64url");
  const supabase = getSupabaseAdmin();
  const { data: inserted, error } = await supabase
    .from("report_shares")
    .insert({
      token,
      plan_type: planType,
      source_id: sourceId,
      owner_id: userId,
      snapshot_payload: snapshot,
    })
    .select("token, plan_type, source_id, created_at, revoked_at")
    .single<{
      token: string;
      plan_type: SharePlanType;
      source_id: string;
      created_at: string;
      revoked_at: string | null;
    }>();

  if (error || !inserted) {
    throw new Error(`Failed to create share snapshot: ${error?.message ?? "unknown"}`);
  }

  return {
    status: "created",
    share: {
      token: inserted.token,
      planType: inserted.plan_type,
      sourceId: inserted.source_id,
      createdAt: inserted.created_at,
      revokedAt: inserted.revoked_at,
    },
  };
}

export async function listSharesForUser(
  userId: string,
  filter?: { planType?: SharePlanType; sourceId?: string },
): Promise<OwnerShareSummary[]> {
  const supabase = getSupabaseAdmin();
  let query = supabase
    .from("report_shares")
    .select("token, plan_type, source_id, created_at, revoked_at")
    .eq("owner_id", userId);

  if (filter?.planType) {
    query = query.eq("plan_type", filter.planType);
  }
  if (filter?.sourceId) {
    query = query.eq("source_id", filter.sourceId);
  }

  const { data, error } = await query
    .order("created_at", { ascending: false })
    .limit(50)
    .returns<
      Array<{
        token: string;
        plan_type: SharePlanType;
        source_id: string;
        created_at: string;
        revoked_at: string | null;
      }>
    >();

  if (error) {
    throw new Error(`Failed to list shares: ${error.message}`);
  }

  return (data ?? []).map((row) => ({
    token: row.token,
    planType: row.plan_type,
    sourceId: row.source_id,
    createdAt: row.created_at,
    revokedAt: row.revoked_at,
  }));
}

export async function getPublicShareByToken(
  token: string,
): Promise<
  | { status: "ok"; share: PublicShareRecord }
  | { status: "revoked" | "not_found" }
> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("report_shares")
    .select("token, plan_type, source_id, snapshot_payload, created_at, revoked_at")
    .eq("token", token)
    .maybeSingle<Omit<ReportShareRow, "owner_id">>();

  if (error) {
    throw new Error(`Failed to load share snapshot: ${error.message}`);
  }
  if (!data) {
    return { status: "not_found" };
  }
  if (data.revoked_at) {
    return { status: "revoked" };
  }

  return {
    status: "ok",
    share: {
      token: data.token,
      planType: data.plan_type,
      sourceId: data.source_id,
      snapshot: data.snapshot_payload,
      createdAt: data.created_at,
    },
  };
}

export async function revokeShareForUser(
  token: string,
  userId: string,
): Promise<"revoked" | "not_found" | "forbidden"> {
  const supabase = getSupabaseAdmin();
  const { data: existing, error: fetchError } = await supabase
    .from("report_shares")
    .select("token, owner_id, revoked_at")
    .eq("token", token)
    .maybeSingle<{ token: string; owner_id: string; revoked_at: string | null }>();

  if (fetchError) {
    throw new Error(`Failed to fetch share for revocation: ${fetchError.message}`);
  }
  if (!existing) {
    return "not_found";
  }
  if (existing.owner_id !== userId) {
    return "forbidden";
  }
  if (existing.revoked_at) {
    return "revoked";
  }

  const { error: updateError } = await supabase
    .from("report_shares")
    .update({ revoked_at: new Date().toISOString() })
    .eq("token", token)
    .eq("owner_id", userId);

  if (updateError) {
    throw new Error(`Failed to revoke share: ${updateError.message}`);
  }

  return "revoked";
}
