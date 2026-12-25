import { fetchReport, type ReportDetailResponse } from "./api";

let pending: { reportId: string; request: Promise<ReportDetailResponse> } | null = null;

export function preloadReport(reportId: string): () => void {
  const entry = { reportId, request: fetchReport(reportId) };
  entry.request.catch(() => undefined);
  pending = entry;
  return () => {
    if (pending === entry) pending = null;
  };
}

export function loadReport(reportId: string): Promise<ReportDetailResponse> {
  const preloaded = pending;
  pending = null;
  return preloaded?.reportId === reportId ? preloaded.request : fetchReport(reportId);
}
