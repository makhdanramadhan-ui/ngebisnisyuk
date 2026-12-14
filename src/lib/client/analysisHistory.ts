export type AnalysisHistoryEventType =
  | "created"
  | "competitor_added"
  | "competitor_removed"
  | "price_updated"
  | "bep_simulated"
  | "ai_generated";

export type AnalysisHistoryEntry = {
  id: string;
  timestamp: string;
  event: AnalysisHistoryEventType;
  score: number | null;
  price?: number;
  competitorCount?: number;
  detail: string;
};

const MAX_HISTORY_ENTRIES = 30;

export function appendAnalysisHistory(
  existing: AnalysisHistoryEntry[] | undefined,
  entry: Omit<AnalysisHistoryEntry, "id" | "timestamp"> & { timestamp?: string },
): AnalysisHistoryEntry[] {
  const next: AnalysisHistoryEntry = {
    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: entry.timestamp ?? new Date().toISOString(),
    event: entry.event,
    score: entry.score,
    ...(entry.price !== undefined ? { price: entry.price } : {}),
    ...(entry.competitorCount !== undefined ? { competitorCount: entry.competitorCount } : {}),
    detail: entry.detail,
  };
  return [next, ...(existing ?? [])].slice(0, MAX_HISTORY_ENTRIES);
}
