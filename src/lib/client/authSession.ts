"use client";

import { useEffect, useSyncExternalStore } from "react";
import {
  fetchCurrentSession,
  hasAuthSessionCookie,
  type SessionCheckResult,
} from "@/lib/auth/client";

const SESSION_TTL_MS = 30_000;
const UNAUTHENTICATED: SessionCheckResult = { status: "unauthenticated", user: null };
const UNAVAILABLE: SessionCheckResult = { status: "unavailable", user: null };

let sessionState: SessionCheckResult | undefined;
let loadedAt = 0;
let inflight: Promise<void> | null = null;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): SessionCheckResult | undefined {
  return sessionState;
}

function getServerSnapshot(): SessionCheckResult | undefined {
  return undefined;
}

export function setAuthSession(session: SessionCheckResult | undefined) {
  sessionState = session;
  loadedAt = session ? Date.now() : 0;
  emit();
}

export function refreshAuthSession(force = false) {
  if (typeof window === "undefined") return;
  if (inflight) return;
  if (!force && sessionState !== undefined && Date.now() - loadedAt < SESSION_TTL_MS) return;

  if (!hasAuthSessionCookie()) {
    if (sessionState?.status !== "unauthenticated") {
      sessionState = UNAUTHENTICATED;
      loadedAt = Date.now();
      emit();
    } else {
      loadedAt = Date.now();
    }
    return;
  }

  inflight = fetchCurrentSession()
    .catch(() => UNAVAILABLE)
    .then((result) => {
      sessionState = result;
      loadedAt = Date.now();
    })
    .finally(() => {
      inflight = null;
      emit();
    });
}

export function useAuthSession({ enabled = true }: { enabled?: boolean } = {}) {
  const session = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  useEffect(() => {
    if (enabled) refreshAuthSession();
  }, [enabled]);

  return session;
}
