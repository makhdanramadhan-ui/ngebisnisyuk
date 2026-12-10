import type { AiAdvice } from "@/lib/ai/advisor";
import type { BreakEvenInput, BreakEvenResult } from "@/lib/finance/breakEven";
import type { BusinessCategory, ConfidenceLevel } from "@/lib/scoring/types";

export type DataSourceType = "cache" | "overpass" | "snapshot";

export type ReportHistoryItem = {
  reportId: string;
  address: string;
  lat: number;
  lng: number;
  radiusKm: number;
  category: BusinessCategory | null;
  topScore: number | null;
  confidenceLevel: ConfidenceLevel;
  dataSource?: DataSourceType;
  snapshotName?: string | null;
  createdAt: string;
};

export type StoredReportExtras = {
  dataSource?: DataSourceType;
  snapshotName?: string | null;
  simulationInput?: BreakEvenInput;
  simulationResult?: BreakEvenResult;
  simulationAdvice?: {
    advice: AiAdvice;
    provider: "groq" | "gemini" | null;
    updatedAt: string;
  };
  checkedPermits?: Record<string, boolean>;
};

const HISTORY_KEY = "radiusaha:history:v1";
const EXTRAS_PREFIX = "radiusaha:report-extras:v1:";
const MAX_HISTORY_ITEMS = 20;

const EMPTY_HISTORY: ReportHistoryItem[] = [];
const EMPTY_EXTRAS: StoredReportExtras = {};

const listeners = new Set<() => void>();
let cachedHistoryRaw: string | null | undefined = undefined;
let cachedHistoryValue: ReportHistoryItem[] = EMPTY_HISTORY;

const extrasCache = new Map<string, { raw: string | null; value: StoredReportExtras }>();

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function emitChange(): void {
  for (const listener of listeners) {
    listener();
  }
}

export function subscribeStorage(listener: () => void): () => void {
  listeners.add(listener);
  if (isBrowser()) {
    window.addEventListener("storage", listener);
  }
  return () => {
    listeners.delete(listener);
    if (isBrowser()) {
      window.removeEventListener("storage", listener);
    }
  };
}

export function getServerReportHistory(): ReportHistoryItem[] {
  return EMPTY_HISTORY;
}

export function getServerReportExtras(): StoredReportExtras {
  return EMPTY_EXTRAS;
}

export function getReportHistory(): ReportHistoryItem[] {
  if (!isBrowser()) return EMPTY_HISTORY;
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY);
    if (raw === cachedHistoryRaw) {
      return cachedHistoryValue;
    }
    cachedHistoryRaw = raw;
    if (!raw) {
      cachedHistoryValue = EMPTY_HISTORY;
      return cachedHistoryValue;
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      cachedHistoryValue = EMPTY_HISTORY;
      return cachedHistoryValue;
    }
    cachedHistoryValue = parsed.filter(
      (item): item is ReportHistoryItem =>
        typeof item === "object" &&
        item !== null &&
        typeof (item as ReportHistoryItem).reportId === "string",
    );
    return cachedHistoryValue;
  } catch {
    cachedHistoryValue = EMPTY_HISTORY;
    return EMPTY_HISTORY;
  }
}

export function saveReportHistoryItem(item: ReportHistoryItem): void {
  if (!isBrowser()) return;
  try {
    const current = getReportHistory().filter((entry) => entry.reportId !== item.reportId);
    const next = [item, ...current].slice(0, MAX_HISTORY_ITEMS);
    window.localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
    emitChange();
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function removeReportHistoryItem(reportId: string): void {
  if (!isBrowser()) return;
  try {
    const next = getReportHistory().filter((entry) => entry.reportId !== reportId);
    window.localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
    emitChange();
  } catch {
    // Ignore storage errors
  }
}

export function getReportExtras(reportId: string): StoredReportExtras {
  if (!isBrowser()) return EMPTY_EXTRAS;
  try {
    const key = `${EXTRAS_PREFIX}${reportId}`;
    const raw = window.localStorage.getItem(key);
    const cached = extrasCache.get(reportId);
    if (cached && cached.raw === raw) {
      return cached.value;
    }
    if (!raw) {
      extrasCache.set(reportId, { raw: null, value: EMPTY_EXTRAS });
      return EMPTY_EXTRAS;
    }
    const parsed: unknown = JSON.parse(raw);
    const value =
      typeof parsed === "object" && parsed !== null ? (parsed as StoredReportExtras) : EMPTY_EXTRAS;
    extrasCache.set(reportId, { raw, value });
    return value;
  } catch {
    return EMPTY_EXTRAS;
  }
}

export function updateReportExtras(
  reportId: string,
  patch: Partial<StoredReportExtras>,
): StoredReportExtras {
  const merged: StoredReportExtras = {
    ...getReportExtras(reportId),
    ...patch,
  };
  if (isBrowser()) {
    try {
      window.localStorage.setItem(`${EXTRAS_PREFIX}${reportId}`, JSON.stringify(merged));
      emitChange();
    } catch {
      // Ignore storage errors
    }
  }
  return merged;
}
