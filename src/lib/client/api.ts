import type { AiAdvice, BusinessPlanInput } from "@/lib/ai/advisor";
import type { BreakEvenInput, BreakEvenResult } from "@/lib/finance/breakEven";
import type { PermitItem } from "@/lib/permits/permits";
import type { BusinessCategory, ScoringResult } from "@/lib/scoring/types";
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
    throw new ApiClientError(
      data.error || `Permintaan gagal (HTTP ${res.status})`,
      res.status,
      data.details,
    );
  }
  return data as T;
}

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
  scores: ScoringResult;
};

export async function analyzeLocation(
  payload: AnalyzeRequestPayload,
): Promise<AnalyzeResponsePayload> {
  const res = await fetch("/api/analyze", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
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
    scores: ScoringResult;
    businessPlan: BusinessPlanInput | null;
    aiAdvice: AiAdvice | null;
    createdAt: string;
  };
  manualCompetitors: ManualCompetitorItem[];
};

export async function fetchReport(reportId: string): Promise<ReportDetailResponse> {
  const res = await fetch(`/api/reports/${encodeURIComponent(reportId)}`);
  return parseJsonResponse<ReportDetailResponse>(res);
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
    headers: { "Content-Type": "application/json" },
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
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return parseJsonResponse<BreakEvenResult>(res);
}

export type AdviceRequestPayload = {
  jenis?: string;
  modal?: number;
  target?: string;
  simulasi?: BreakEvenInput;
};

export type AdviceResponsePayload = {
  available: boolean;
  provider: "groq" | "gemini" | null;
  cached: boolean;
  advice: AiAdvice | null;
  error?: string;
};

export async function requestAiAdvice(
  reportId: string,
  payload: AdviceRequestPayload,
): Promise<AdviceResponsePayload> {
  const res = await fetch(`/api/reports/${encodeURIComponent(reportId)}/advice`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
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

export async function askAssistant(
  messages: AssistantChatMessage[],
  context: { page?: string; reportId?: string },
): Promise<{ reply: string; provider: "groq" | "gemini" }> {
  const res = await fetch("/api/assistant", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ messages, context }),
  });
  return parseJsonResponse<{ reply: string; provider: "groq" | "gemini" }>(res);
}
