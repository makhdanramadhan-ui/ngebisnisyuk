import type { AiAdvice } from "@/lib/ai/advisor";
import type { OnlineAnalysisResult, OnlineBepResult } from "@/lib/online/types";

export const ONLINE_HISTORY_KEY = "ngebisnisyuk:online-history:v1";
const ONLINE_EXTRAS_PREFIX = "ngebisnisyuk:online-extras:v1:";
const MAX_ONLINE_HISTORY_ITEMS = 10;

export type OnlineBepInputSnapshot = {
  modalAwal: number;
  hargaJual: number;
  hppPerUnit: number;
  packingCostPerUnit: number;
  marketplaceFeePct: number;
  adsPct: number;
  biayaTetapBulanan: number;
  penjualanPerHari: number;
  hariBukaPerBulan: number;
};

export type OnlineStoredExtras = {
  shopUrls?: Record<string, string>;
  bepInput?: OnlineBepInputSnapshot;
  bepResult?: OnlineBepResult | null;
  advice?: {
    advice: AiAdvice;
    provider: "groq" | "gemini" | null;
    updatedAt: string;
  };
  checkedPermits?: Record<string, boolean>;
};

const EMPTY_HISTORY: OnlineAnalysisResult[] = [];
const EMPTY_EXTRAS: OnlineStoredExtras = {};

const listeners = new Set<() => void>();
let cachedHistoryRaw: string | null | undefined = undefined;
let cachedHistoryValue: OnlineAnalysisResult[] = EMPTY_HISTORY;

const extrasCache = new Map<string, { raw: string | null; value: OnlineStoredExtras }>();

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function emitChange(): void {
  for (const listener of listeners) {
    listener();
  }
}

export function subscribeOnlineStorage(listener: () => void): () => void {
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

export function getServerOnlineHistory(): OnlineAnalysisResult[] {
  return EMPTY_HISTORY;
}

export function getServerOnlineExtras(): OnlineStoredExtras {
  return EMPTY_EXTRAS;
}

export function loadOnlineHistory(): OnlineAnalysisResult[] {
  if (!isBrowser()) return EMPTY_HISTORY;
  try {
    const raw = window.localStorage.getItem(ONLINE_HISTORY_KEY);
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
      (item): item is OnlineAnalysisResult =>
        typeof item === "object" &&
        item !== null &&
        typeof (item as OnlineAnalysisResult).id === "string",
    );
    return cachedHistoryValue;
  } catch {
    cachedHistoryValue = EMPTY_HISTORY;
    return EMPTY_HISTORY;
  }
}

export function saveOnlineHistory(item: OnlineAnalysisResult): OnlineAnalysisResult[] {
  const next = [item, ...loadOnlineHistory().filter((entry) => entry.id !== item.id)].slice(
    0,
    MAX_ONLINE_HISTORY_ITEMS,
  );
  if (isBrowser()) {
    try {
      window.localStorage.setItem(ONLINE_HISTORY_KEY, JSON.stringify(next));
      emitChange();
    } catch {
      // Ignore storage quota or private-mode errors
    }
  }
  return next;
}

export function getOnlineReportById(id: string): OnlineAnalysisResult | null {
  return loadOnlineHistory().find((entry) => entry.id === id) ?? null;
}

export function removeOnlineHistoryItem(id: string): void {
  if (!isBrowser()) return;
  try {
    const next = loadOnlineHistory().filter((entry) => entry.id !== id);
    window.localStorage.setItem(ONLINE_HISTORY_KEY, JSON.stringify(next));
    window.localStorage.removeItem(`${ONLINE_EXTRAS_PREFIX}${id}`);
    extrasCache.delete(id);
    emitChange();
  } catch {
    // Ignore storage errors
  }
}

export function getOnlineExtras(reportId: string): OnlineStoredExtras {
  if (!isBrowser()) return EMPTY_EXTRAS;
  try {
    const key = `${ONLINE_EXTRAS_PREFIX}${reportId}`;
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
      typeof parsed === "object" && parsed !== null ? (parsed as OnlineStoredExtras) : EMPTY_EXTRAS;
    extrasCache.set(reportId, { raw, value });
    return value;
  } catch {
    return EMPTY_EXTRAS;
  }
}

export function updateOnlineExtras(
  reportId: string,
  patch: Partial<OnlineStoredExtras>,
): OnlineStoredExtras {
  const merged: OnlineStoredExtras = {
    ...getOnlineExtras(reportId),
    ...patch,
  };
  if (isBrowser()) {
    try {
      window.localStorage.setItem(`${ONLINE_EXTRAS_PREFIX}${reportId}`, JSON.stringify(merged));
      extrasCache.delete(reportId);
      emitChange();
    } catch {
      // Ignore storage errors
    }
  }
  return merged;
}
