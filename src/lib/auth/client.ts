import { ApiClientError } from "@/lib/client/api";
import { setStorageAccountScope } from "@/lib/client/accountScope";
import type { OnlineAnalysisResult } from "@/lib/online/types";
import type { BusinessCategory } from "@/lib/scoring/types";
import type { OnlinePlanSummary } from "@/lib/supabase/onlinePlans";
import type { OwnerShareSummary, SharePlanType } from "@/lib/supabase/shares";

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  avatar_url?: string | null;
};

export type UserReportSummary = {
  id: string;
  title?: string | null;
  address: string | null;
  lat: number;
  lng: number;
  radiusKm: number;
  jenis?: BusinessCategory | string | null;
  topScore: number | null;
  confidenceLevel?: "Tinggi" | "Sedang" | "Rendah";
  isFavorite?: boolean;
  isArchived?: boolean;
  sourceReportId?: string | null;
  createdAt: string;
  updatedAt?: string;
};

async function parseAuthResponse<T>(res: Response): Promise<T> {
  const contentType = res.headers.get("content-type") ?? "";
  const data = contentType.includes("application/json")
    ? ((await res.json().catch(() => ({}))) as { error?: string; details?: unknown })
    : {};

  if (!res.ok) {
    if (res.status === 404 || res.status === 503) {
      throw new ApiClientError(
        "Layanan autentikasi backend belum aktif. Pastikan endpoint /api/auth/* sudah di-deploy.",
        res.status,
      );
    }
    throw new ApiClientError(
      data.error || `Permintaan autentikasi gagal (HTTP ${res.status})`,
      res.status,
      data.details,
    );
  }

  return data as T;
}

export async function registerUser(payload: {
  name: string;
  email: string;
  password: string;
}): Promise<{ user: AuthUser }> {
  const res = await fetch("/api/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    body: JSON.stringify(payload),
  });
  const data = await parseAuthResponse<{ user: AuthUser }>(res);
  setStorageAccountScope(data.user.id);
  return data;
}

export async function loginUser(payload: {
  email: string;
  password: string;
}): Promise<{ user: AuthUser }> {
  const res = await fetch("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    body: JSON.stringify(payload),
  });
  const data = await parseAuthResponse<{ user: AuthUser }>(res);
  setStorageAccountScope(data.user.id);
  return data;
}

export async function logoutUser(): Promise<{ ok: boolean }> {
  const res = await fetch("/api/auth/logout", {
    method: "POST",
    credentials: "same-origin",
  });
  setStorageAccountScope(null);
  return parseAuthResponse<{ ok: boolean }>(res);
}

export type SessionCheckResult =
  | { status: "authenticated"; user: AuthUser }
  | { status: "unauthenticated"; user: null }
  | { status: "unavailable"; user: null };

export function hasAuthSessionCookie(): boolean {
  if (typeof document === "undefined") return false;
  return /(?:^|;\s*)sb-[^=;]*-auth-token(?:\.\d+)?=/.test(document.cookie);
}

export async function fetchCurrentSession(): Promise<SessionCheckResult> {
  try {
    const res = await fetch("/api/auth/me", {
      method: "GET",
      credentials: "same-origin",
      cache: "no-store",
    });

    if (res.status === 401) {
      setStorageAccountScope(null);
      return { status: "unauthenticated", user: null };
    }
    if (res.status === 404 || res.status === 503) {
      setStorageAccountScope(null);
      return { status: "unavailable", user: null };
    }
    if (!res.ok) {
      setStorageAccountScope(null);
      return { status: "unauthenticated", user: null };
    }

    const data = (await res.json()) as { user?: AuthUser };
    if (data.user) {
      setStorageAccountScope(data.user.id);
      return { status: "authenticated", user: data.user };
    }
    setStorageAccountScope(null);
    return { status: "unauthenticated", user: null };
  } catch {
    return { status: "unavailable", user: null };
  }
}

export async function fetchUserReports(includeArchived = false): Promise<UserReportSummary[] | null> {
  try {
    const res = await fetch(`/api/reports?includeArchived=${includeArchived ? "true" : "false"}`, {
      method: "GET",
      credentials: "same-origin",
      cache: "no-store",
    });
    if (!res.ok) {
      return null;
    }
    const data = (await res.json()) as { reports?: UserReportSummary[] };
    return Array.isArray(data.reports) ? data.reports : null;
  } catch {
    return null;
  }
}

export async function deleteUserReport(reportId: string): Promise<boolean> {
  try {
    const res = await fetch(`/api/reports/${encodeURIComponent(reportId)}`, {
      method: "DELETE",
      credentials: "same-origin",
    });
    return res.ok || res.status === 404;
  } catch {
    return false;
  }
}

export async function fetchUserOnlinePlans(includeArchived = false): Promise<OnlinePlanSummary[] | null> {
  try {
    const res = await fetch(`/api/online/plans?includeArchived=${includeArchived ? "true" : "false"}`, {
      method: "GET",
      credentials: "same-origin",
      cache: "no-store",
    });
    if (!res.ok) {
      return null;
    }
    const data = (await res.json()) as { plans?: OnlinePlanSummary[] };
    return Array.isArray(data.plans) ? data.plans : null;
  } catch {
    return null;
  }
}

export async function fetchUserOnlinePlanById(planId: string): Promise<{
  plan: OnlinePlanSummary;
  analysis: OnlineAnalysisResult;
  extras: Record<string, unknown>;
} | null> {
  try {
    const res = await fetch(`/api/online/plans/${encodeURIComponent(planId)}`, {
      method: "GET",
      credentials: "same-origin",
      cache: "no-store",
    });
    if (!res.ok) {
      return null;
    }
    return (await res.json()) as {
      plan: OnlinePlanSummary;
      analysis: OnlineAnalysisResult;
      extras: Record<string, unknown>;
    };
  } catch {
    return null;
  }
}

export async function saveUserOnlinePlan(payload: {
  analysis: OnlineAnalysisResult;
  title?: string | null;
  extras?: Record<string, unknown>;
}): Promise<{ plan: OnlinePlanSummary; analysis: OnlineAnalysisResult } | null> {
  try {
    const res = await fetch("/api/online/plans", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      return null;
    }
    return (await res.json()) as { plan: OnlinePlanSummary; analysis: OnlineAnalysisResult };
  } catch {
    return null;
  }
}

export async function updateUserOnlinePlan(
  planId: string,
  patch: {
    title?: string | null;
    isFavorite?: boolean;
    isArchived?: boolean;
    analysis?: OnlineAnalysisResult;
    extras?: Record<string, unknown>;
  },
): Promise<boolean> {
  try {
    const res = await fetch(`/api/online/plans/${encodeURIComponent(planId)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify(patch),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function deleteUserOnlinePlan(planId: string): Promise<boolean> {
  try {
    const res = await fetch(`/api/online/plans/${encodeURIComponent(planId)}`, {
      method: "DELETE",
      credentials: "same-origin",
    });
    return res.ok || res.status === 404;
  } catch {
    return false;
  }
}

export type ShareLinkItem = OwnerShareSummary & { url: string };

export async function listReportShares(
  planType: SharePlanType,
  sourceId: string,
): Promise<ShareLinkItem[]> {
  const res = await fetch(
    `/api/shares?planType=${encodeURIComponent(planType)}&sourceId=${encodeURIComponent(sourceId)}`,
    { method: "GET", credentials: "same-origin", cache: "no-store" },
  );
  if (!res.ok) return [];
  const data = (await res.json()) as { shares?: ShareLinkItem[] };
  return Array.isArray(data.shares) ? data.shares : [];
}

export async function createReportShare(
  planType: SharePlanType,
  sourceId: string,
): Promise<ShareLinkItem> {
  const res = await fetch("/api/shares", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    body: JSON.stringify({ planType, sourceId }),
  });
  const data = await parseAuthResponse<{ share: ShareLinkItem }>(res);
  return data.share;
}

export async function revokeReportShare(token: string): Promise<boolean> {
  const res = await fetch(`/api/shares/${encodeURIComponent(token)}`, {
    method: "DELETE",
    credentials: "same-origin",
  });
  return res.ok;
}

export function sanitizeNextPath(nextParam: string | null | undefined): string {
  if (!nextParam) return "/dashboard";
  const trimmed = nextParam.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) {
    return "/dashboard";
  }
  return trimmed;
}

/** Returns the explicit `?next=` target only when it is a safe internal path. */
export function sanitizeExplicitNext(nextParam: string | null | undefined): string | null {
  if (!nextParam) return null;
  const trimmed = nextParam.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) return null;
  return trimmed;
}

/**
 * Smart post-login redirect: honour an explicit `?next=` path, otherwise send users
 * with at least one saved plan (server Offline, local Offline, or local Online) to
 * `/dashboard`, and new users with zero plans to `/planning`.
 */
export async function resolvePostLoginPath(nextParam?: string | null): Promise<string> {
  const explicit = sanitizeExplicitNext(nextParam);
  if (explicit) return explicit;

  const [reports, onlinePlans] = await Promise.all([fetchUserReports(), fetchUserOnlinePlans()]);
  if ((reports && reports.length > 0) || (onlinePlans && onlinePlans.length > 0)) {
    return "/dashboard";
  }
  return "/planning";
}
