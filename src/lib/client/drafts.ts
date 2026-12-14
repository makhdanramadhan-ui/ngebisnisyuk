"use client";

import { useSyncExternalStore } from "react";
import { getStorageAccountScope } from "@/lib/client/accountScope";
import type { OnlinePlatform } from "@/lib/online/types";
import type { BusinessCategory } from "@/lib/scoring/types";

export type DraftStatusState = {
  status: "idle" | "saving" | "saved" | "error";
  savedAt: string | null;
};

export type OfflineDraft = {
  category: BusinessCategory;
  lat: number;
  lng: number;
  address: string;
  radiusKm: 0.5 | 1 | 2;
  modalText: string;
  target: string;
  savedAt: string;
};

export type OnlineDraft = {
  businessIdea: string;
  nicheId: string;
  platform: OnlinePlatform;
  plannedPrice: string;
  hppPerUnit: string;
  packingCostPerUnit: string;
  adsPct: string;
  useLiveSerpApi: boolean;
  savedAt: string;
};

const DRAFT_KEY_PREFIX = "ngebisnisyuk:draft";
const ONBOARDING_KEY_PREFIX = "ngebisnisyuk:onboarding-dismissed";

const SERVER_SNAPSHOT: DraftStatusState = { status: "idle", savedAt: null };
let currentStatus: DraftStatusState = SERVER_SNAPSHOT;
const listeners = new Set<() => void>();

function emitStatus(next: DraftStatusState) {
  currentStatus = next;
  listeners.forEach((listener) => listener());
}

export function setDraftStatus(status: DraftStatusState["status"], savedAt: string | null = null) {
  emitStatus({ status, savedAt });
}

export function useDraftStatus(): DraftStatusState {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => currentStatus,
    () => SERVER_SNAPSHOT,
  );
}

function draftKey(mode: "offline" | "online"): string {
  return `${DRAFT_KEY_PREFIX}:${getStorageAccountScope()}:${mode}`;
}

export function loadDraft<T>(mode: "offline" | "online"): T | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(draftKey(mode));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as T & { savedAt?: string };
    if (parsed && typeof parsed === "object" && parsed.savedAt) {
      emitStatus({ status: "saved", savedAt: parsed.savedAt });
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveDraft<T extends { savedAt: string }>(mode: "offline" | "online", draft: T): boolean {
  if (typeof window === "undefined") return false;
  try {
    localStorage.setItem(draftKey(mode), JSON.stringify(draft));
    emitStatus({ status: "saved", savedAt: draft.savedAt });
    return true;
  } catch {
    emitStatus({ status: "error", savedAt: currentStatus.savedAt });
    return false;
  }
}

export function clearDraft(mode: "offline" | "online"): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(draftKey(mode));
  } catch {}
  emitStatus({ status: "idle", savedAt: null });
}

export function isOnboardingDismissed(surface: "gateway" | "offline" | "online"): boolean {
  if (typeof window === "undefined") return false;
  try {
    return localStorage.getItem(`${ONBOARDING_KEY_PREFIX}:${getStorageAccountScope()}:${surface}`) === "1";
  } catch {
    return false;
  }
}

export function dismissOnboarding(surface: "gateway" | "offline" | "online"): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(`${ONBOARDING_KEY_PREFIX}:${getStorageAccountScope()}:${surface}`, "1");
  } catch {}
}
