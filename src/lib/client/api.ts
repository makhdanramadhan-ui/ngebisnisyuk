import type { AiAdvice, BusinessPlanInput } from "@/lib/ai/advisor";
import type { BreakEvenInput, BreakEvenResult } from "@/lib/finance/breakEven";
import type { OnlineAnalysisResult, OnlineBepResult } from "@/lib/online/types";
import type { PermitItem } from "@/lib/permits/permits";
import type { BusinessCategory, ScoringResult } from "@/lib/scoring/types";
import { readLocale, tx } from "./locale";
import type { DataSourceType } from "./storage";

export class ApiClientError extends Error {
  status: number;
  details?: unknown;

  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.details = details;
  }
}

async function parseJsonResponse<T>(res: Response): Promise<T> {
  const data = (await res.json().catch(() => ({}))) as { error?: string; details?: unknown };
  if (!res.ok) {
    const locale = readLocale();
    throw new ApiClientError(
      data.error || tx(locale, `Permintaan gagal (HTTP ${res.status})`, `Request failed (HTTP ${res.status})`),
      res.status,
      data.details,
    );
  }
  return data as T;
}

export type OsmMeta = {
  dataSource: DataSourceType;
  snapshotName: string | null;
  fetchedAt: string | null;
  expiresAt: string | null;
  isStale: boolean;
};

export type GeocodeResultItem = {
  placeId: number;
  displayName: string;
  lat: number;
  lng: number;
  type: string;
};

export async function searchGeocode(query: string, limit = 5): Promise<GeocodeResultItem[]> {
  const params = new URLSearchParams({ q: query.trim(), limit: String(limit) });
  const res = await fetch(`/api/geocode?${params.toString()}`);
  const data = await parseJsonResponse<{ results: GeocodeResultItem[] }>(res);
  return data.results;
}

export type AnalyzeRequestPayload = {
  lat: number;
  lng: number;
  radiusKm: 0.5 | 1 | 2;
  address?: string;
  businessPlan?: BusinessPlanInput;
};

export type AnalyzeResponsePayload = {
  reportId: string;
  dataSource: DataSourceType;
  snapshotName: string | null;
  osmMeta?: OsmMeta;
  scores: ScoringResult;
};

export async function analyzeLocation(
  payload: AnalyzeRequestPayload,
): Promise<AnalyzeResponsePayload> {
  const res = await fetch("/api/analyze", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-locale": readLocale() },
    body: JSON.stringify(payload),
  });
  return parseJsonResponse<AnalyzeResponsePayload>(res);
}

export type ManualCompetitorItem = {
  id: string;
  report_id: string;
  category: BusinessCategory;
  lat: number;
  lng: number;
  name: string;
  created_at: string;
};

export type ReportDetailResponse = {
  report: {
    id: string;
    lat: number;
    lng: number;
    radiusKm: number;
    address: string | null;
    title?: string | null;
    isFavorite?: boolean;
    isArchived?: boolean;
    sourceReportId?: string | null;
    extras?: Record<string, unknown>;
    osmMeta?: OsmMeta | null;
    scores: ScoringResult;
    businessPlan: BusinessPlanInput | null;
    aiAdvice: AiAdvice | null;
    createdAt: string;
    updatedAt?: string | null;
  };
  manualCompetitors: ManualCompetitorItem[];
};

export async function fetchReport(reportId: string): Promise<ReportDetailResponse> {
  const res = await fetch(`/api/reports/${encodeURIComponent(reportId)}`);
  return parseJsonResponse<ReportDetailResponse>(res);
}

export async function patchReport(
  reportId: string,
  payload: {
    title?: string | null;
    isFavorite?: boolean;
    isArchived?: boolean;
    extras?: Record<string, unknown>;
  },
): Promise<{ report: ReportDetailResponse["report"] }> {
  const res = await fetch(`/api/reports/${encodeURIComponent(reportId)}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", "x-locale": readLocale() },
    body: JSON.stringify(payload),
  });
  return parseJsonResponse<{ report: ReportDetailResponse["report"] }>(res);
}

export async function duplicateReport(
  reportId: string,
): Promise<{ report: ReportDetailResponse["report"] }> {
  const res = await fetch(`/api/reports/${encodeURIComponent(reportId)}/duplicate`, {
    method: "POST",
    headers: { "x-locale": readLocale() },
  });
  return parseJsonResponse<{ report: ReportDetailResponse["report"] }>(res);
}

export async function deleteReport(reportId: string): Promise<{ deletedId: string }> {
  const res = await fetch(`/api/reports/${encodeURIComponent(reportId)}`, {
    method: "DELETE",
  });
  return parseJsonResponse<{ deletedId: string }>(res);
}

export async function addManualCompetitor(
  reportId: string,
  payload: { category: BusinessCategory; lat: number; lng: number; name: string },
): Promise<{ competitor: ManualCompetitorItem; scores: ScoringResult }> {
  const res = await fetch(`/api/reports/${encodeURIComponent(reportId)}/competitors`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-locale": readLocale() },
    body: JSON.stringify(payload),
  });
  return parseJsonResponse<{ competitor: ManualCompetitorItem; scores: ScoringResult }>(res);
}

export async function deleteManualCompetitor(
  reportId: string,
  competitorId: string,
): Promise<{ deletedId: string; scores: ScoringResult }> {
  const res = await fetch(
    `/api/reports/${encodeURIComponent(reportId)}/competitors/${encodeURIComponent(competitorId)}`,
    { method: "DELETE" },
  );
  return parseJsonResponse<{ deletedId: string; scores: ScoringResult }>(res);
}

export async function runBreakEvenSimulation(payload: BreakEvenInput): Promise<BreakEvenResult> {
  const res = await fetch("/api/simulate", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-locale": readLocale() },
    body: JSON.stringify(payload),
  });
  return parseJsonResponse<BreakEvenResult>(res);
}

export type AdviceRequestPayload = {
  jenis?: string;
  modal?: number;
  target?: string;
  simulasi?: BreakEvenInput;
  locale?: "id" | "en";
};

export type AdviceResponsePayload = {
  available: boolean;
  provider: "groq" | "gemini" | "cache" | null;
  cached: boolean;
  advice: AiAdvice | null;
  error?: string;
};

export async function requestAiAdvice(
  reportId: string,
  payload: AdviceRequestPayload,
): Promise<AdviceResponsePayload> {
  const locale = payload.locale ?? readLocale();
  const res = await fetch(`/api/reports/${encodeURIComponent(reportId)}/advice`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-locale": locale },
    body: JSON.stringify({ ...payload, locale }),
  });
  return parseJsonResponse<AdviceResponsePayload>(res);
}

export async function fetchPermits(
  kategori: BusinessCategory,
): Promise<{ kategori: BusinessCategory; items: PermitItem[] }> {
  const res = await fetch(`/api/permits?kategori=${encodeURIComponent(kategori)}`);
  return parseJsonResponse<{ kategori: BusinessCategory; items: PermitItem[] }>(res);
}

export type AssistantChatMessage = { role: "user" | "assistant"; content: string };

export type AssistantPlanRef = { type: "offline" | "online"; id: string };

export type AssistantSessionView = {
  planTitle: string;
  messages: AssistantChatMessage[];
  hasMemory: boolean;
};

export type AssistantReply = {
  reply: string;
  provider: "groq" | "gemini";
  hasMemory: boolean;
};

function assistantSessionUrl(plan: AssistantPlanRef): string {
  const params = new URLSearchParams({ planType: plan.type, planId: plan.id });
  return `/api/assistant/session?${params.toString()}`;
}

export async function fetchAssistantSession(
  plan: AssistantPlanRef,
): Promise<AssistantSessionView> {
  return parseJsonResponse<AssistantSessionView>(await fetch(assistantSessionUrl(plan)));
}

export async function resetAssistantSession(plan: AssistantPlanRef): Promise<void> {
  await parseJsonResponse<{ ok: true }>(
    await fetch(assistantSessionUrl(plan), { method: "DELETE" }),
  );
}

export async function askAssistant(
  message: string,
  plan: AssistantPlanRef,
): Promise<AssistantReply> {
  const locale = readLocale();
  const res = await fetch("/api/assistant", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-locale": locale },
    body: JSON.stringify({ message, context: { plan, locale } }),
  });
  return parseJsonResponse<AssistantReply>(res);
}

export type OnlinePlanRecord = {
  id: string;
  userId: string;
  title: string | null;
  businessIdea: string;
  nicheId: string;
  nicheLabel: string;
  platform: string;
  analysis: OnlineAnalysisResult;
  extras: Record<string, unknown> & {
    bepResult?: OnlineBepResult | null;
  };
  isFavorite: boolean;
  isArchived: boolean;
  sourcePlanId: string | null;
  createdAt: string;
  updatedAt: string;
};

export async function fetchOnlinePlans(includeArchived = false): Promise<OnlinePlanRecord[]> {
  const res = await fetch(`/api/online/plans?includeArchived=${includeArchived ? "true" : "false"}`);
  const data = await parseJsonResponse<{ plans: OnlinePlanRecord[] }>(res);
  return data.plans;
}

export async function saveOnlinePlan(payload: {
  analysis: OnlineAnalysisResult;
  title?: string | null;
  extras?: Record<string, unknown>;
}): Promise<OnlinePlanRecord> {
  const res = await fetch("/api/online/plans", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-locale": readLocale() },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonResponse<{ plan: OnlinePlanRecord }>(res);
  return data.plan;
}

export async function patchOnlinePlan(
  planId: string,
  payload: {
    title?: string | null;
    isFavorite?: boolean;
    isArchived?: boolean;
    analysis?: OnlineAnalysisResult;
    extras?: Record<string, unknown>;
  },
): Promise<OnlinePlanRecord> {
  const res = await fetch(`/api/online/plans/${encodeURIComponent(planId)}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", "x-locale": readLocale() },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonResponse<{ plan: OnlinePlanRecord }>(res);
  return data.plan;
}

export async function duplicateOnlinePlan(planId: string): Promise<OnlinePlanRecord> {
  const res = await fetch(`/api/online/plans/${encodeURIComponent(planId)}/duplicate`, {
    method: "POST",
    headers: { "x-locale": readLocale() },
  });
  const data = await parseJsonResponse<{ plan: OnlinePlanRecord }>(res);
  return data.plan;
}

export async function deleteOnlinePlan(planId: string): Promise<{ deletedId: string }> {
  const res = await fetch(`/api/online/plans/${encodeURIComponent(planId)}`, {
    method: "DELETE",
  });
  return parseJsonResponse<{ deletedId: string }>(res);
}
