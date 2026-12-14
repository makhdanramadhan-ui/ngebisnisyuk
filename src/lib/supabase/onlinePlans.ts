import crypto from "node:crypto";
import type { OnlineAnalysisResult } from "@/lib/online/types";
import { getSupabaseAdmin } from "./server";

export type OnlinePlanRow = {
  id: string;
  user_id: string;
  title: string | null;
  business_idea: string;
  niche_id: string;
  niche_label: string;
  platform: string;
  analysis: OnlineAnalysisResult;
  extras: Record<string, unknown>;
  is_favorite: boolean;
  is_archived: boolean;
  source_plan_id: string | null;
  created_at: string;
  updated_at: string;
};

export type OnlinePlanSummary = {
  id: string;
  title: string | null;
  businessIdea: string;
  nicheId: string;
  nicheLabel: string;
  platform: OnlineAnalysisResult["platform"];
  score: number | null;
  label: OnlineAnalysisResult["label"];
  hasMarketSample: boolean;
  dataSource: OnlineAnalysisResult["dataSource"];
  isFavorite: boolean;
  isArchived: boolean;
  sourcePlanId: string | null;
  createdAt: string;
  updatedAt: string;
};

export function toOnlinePlanSummary(row: OnlinePlanRow): OnlinePlanSummary {
  return {
    id: row.id,
    title: row.title,
    businessIdea: row.business_idea,
    nicheId: row.niche_id,
    nicheLabel: row.niche_label,
    platform: row.analysis.platform,
    score: row.analysis.score ?? null,
    label: row.analysis.label ?? null,
    hasMarketSample: row.analysis.hasMarketSample ?? row.analysis.competitors.length > 0,
    dataSource: row.analysis.dataSource,
    isFavorite: Boolean(row.is_favorite),
    isArchived: Boolean(row.is_archived),
    sourcePlanId: row.source_plan_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function listOnlinePlansForUser(
  userId: string,
  options: { includeArchived?: boolean } = {},
): Promise<OnlinePlanSummary[]> {
  const supabase = getSupabaseAdmin();
  let query = supabase
    .from("online_plans")
    .select("*")
    .eq("user_id", userId);

  if (!options.includeArchived) {
    query = query.eq("is_archived", false);
  }

  const { data, error } = await query
    .order("is_favorite", { ascending: false })
    .order("updated_at", { ascending: false })
    .limit(50)
    .returns<OnlinePlanRow[]>();

  if (error) {
    throw new Error(`Failed to fetch online plans: ${error.message}`);
  }

  return (data ?? []).map(toOnlinePlanSummary);
}

export async function getOnlinePlanForUser(
  planId: string,
  userId: string,
): Promise<{ status: "ok"; plan: OnlinePlanRow } | { status: "not_found" | "forbidden" }> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("online_plans")
    .select("*")
    .eq("id", planId)
    .maybeSingle<OnlinePlanRow>();

  if (error) {
    throw new Error(`Failed to fetch online plan: ${error.message}`);
  }
  if (!data) {
    return { status: "not_found" };
  }
  if (data.user_id !== userId) {
    return { status: "forbidden" };
  }
  return { status: "ok", plan: data };
}

export async function saveOnlinePlanForUser(
  userId: string,
  input: {
    analysis: OnlineAnalysisResult;
    title?: string | null;
    extras?: Record<string, unknown>;
  },
): Promise<{ status: "saved"; plan: OnlinePlanRow } | { status: "forbidden" }> {
  const supabase = getSupabaseAdmin();
  const planId = input.analysis.id || crypto.randomBytes(6).toString("hex");
  const { data: existing, error: fetchError } = await supabase
    .from("online_plans")
    .select("id, user_id, extras, title, is_favorite, is_archived, source_plan_id")
    .eq("id", planId)
    .maybeSingle<Pick<OnlinePlanRow, "id" | "user_id" | "extras" | "title" | "is_favorite" | "is_archived" | "source_plan_id">>();

  if (fetchError) {
    throw new Error(`Failed to check online plan ownership: ${fetchError.message}`);
  }
  if (existing && existing.user_id !== userId) {
    return { status: "forbidden" };
  }

  const nowIso = new Date().toISOString();
  const mergedExtras = {
    ...(existing?.extras ?? {}),
    ...(input.extras ?? {}),
  };

  if (existing) {
    const { data: updated, error: updateError } = await supabase
      .from("online_plans")
      .update({
        title: input.title !== undefined ? input.title : existing.title,
        business_idea: input.analysis.businessIdea,
        niche_id: input.analysis.nicheId,
        niche_label: input.analysis.nicheLabel,
        platform: input.analysis.platform,
        analysis: { ...input.analysis, id: planId },
        extras: mergedExtras,
        updated_at: nowIso,
      })
      .eq("id", planId)
      .eq("user_id", userId)
      .select("*")
      .single<OnlinePlanRow>();

    if (updateError || !updated) {
      throw new Error(`Failed to update online plan: ${updateError?.message ?? "unknown"}`);
    }
    return { status: "saved", plan: updated };
  }

  const { data: inserted, error: insertError } = await supabase
    .from("online_plans")
    .insert({
      id: planId,
      user_id: userId,
      title: input.title ?? null,
      business_idea: input.analysis.businessIdea,
      niche_id: input.analysis.nicheId,
      niche_label: input.analysis.nicheLabel,
      platform: input.analysis.platform,
      analysis: { ...input.analysis, id: planId },
      extras: mergedExtras,
      is_favorite: false,
      is_archived: false,
      source_plan_id: null,
      created_at: input.analysis.createdAt || nowIso,
      updated_at: nowIso,
    })
    .select("*")
    .single<OnlinePlanRow>();

  if (insertError || !inserted) {
    throw new Error(`Failed to save online plan: ${insertError?.message ?? "unknown"}`);
  }

  return { status: "saved", plan: inserted };
}

export async function updateOnlinePlanForUser(
  planId: string,
  userId: string,
  patch: {
    title?: string | null;
    isFavorite?: boolean;
    isArchived?: boolean;
    analysis?: OnlineAnalysisResult;
    extras?: Record<string, unknown>;
  },
): Promise<{ status: "updated"; plan: OnlinePlanRow } | { status: "not_found" | "forbidden" }> {
  const existingOutcome = await getOnlinePlanForUser(planId, userId);
  if (existingOutcome.status !== "ok") {
    return existingOutcome;
  }

  const existing = existingOutcome.plan;
  const updates: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };

  if (patch.title !== undefined) updates.title = patch.title;
  if (patch.isFavorite !== undefined) updates.is_favorite = patch.isFavorite;
  if (patch.isArchived !== undefined) updates.is_archived = patch.isArchived;
  if (patch.analysis !== undefined) {
    updates.analysis = { ...patch.analysis, id: planId };
    updates.business_idea = patch.analysis.businessIdea;
    updates.niche_id = patch.analysis.nicheId;
    updates.niche_label = patch.analysis.nicheLabel;
    updates.platform = patch.analysis.platform;
  }
  if (patch.extras !== undefined) {
    updates.extras = {
      ...(existing.extras ?? {}),
      ...patch.extras,
    };
  }

  const supabase = getSupabaseAdmin();
  const { data: updated, error } = await supabase
    .from("online_plans")
    .update(updates)
    .eq("id", planId)
    .eq("user_id", userId)
    .select("*")
    .single<OnlinePlanRow>();

  if (error || !updated) {
    throw new Error(`Failed to update online plan: ${error?.message ?? "unknown"}`);
  }

  return { status: "updated", plan: updated };
}

export async function duplicateOnlinePlanForUser(
  planId: string,
  userId: string,
): Promise<{ status: "duplicated"; plan: OnlinePlanRow } | { status: "not_found" | "forbidden" }> {
  const existingOutcome = await getOnlinePlanForUser(planId, userId);
  if (existingOutcome.status !== "ok") {
    return existingOutcome;
  }

  const source = existingOutcome.plan;
  const newId = crypto.randomBytes(6).toString("hex");
  const nowIso = new Date().toISOString();
  const baseTitle = source.title?.trim() || source.business_idea || source.niche_label;

  const supabase = getSupabaseAdmin();
  const { data: inserted, error } = await supabase
    .from("online_plans")
    .insert({
      id: newId,
      user_id: userId,
      title: `${baseTitle} (Salinan)`.slice(0, 140),
      business_idea: source.business_idea,
      niche_id: source.niche_id,
      niche_label: source.niche_label,
      platform: source.platform,
      analysis: { ...source.analysis, id: newId, createdAt: nowIso },
      extras: source.extras ?? {},
      is_favorite: false,
      is_archived: false,
      source_plan_id: source.id,
      created_at: nowIso,
      updated_at: nowIso,
    })
    .select("*")
    .single<OnlinePlanRow>();

  if (error || !inserted) {
    throw new Error(`Failed to duplicate online plan: ${error?.message ?? "unknown"}`);
  }

  return { status: "duplicated", plan: inserted };
}

export async function deleteOnlinePlanForUser(
  planId: string,
  userId: string,
): Promise<"deleted" | "not_found" | "forbidden"> {
  const existingOutcome = await getOnlinePlanForUser(planId, userId);
  if (existingOutcome.status !== "ok") {
    return existingOutcome.status;
  }

  const supabase = getSupabaseAdmin();
  const { error } = await supabase
    .from("online_plans")
    .delete()
    .eq("id", planId)
    .eq("user_id", userId);

  if (error) {
    throw new Error(`Failed to delete online plan: ${error.message}`);
  }

  return "deleted";
}
