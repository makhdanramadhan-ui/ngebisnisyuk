import { ApiClientError } from "@/lib/client/api";
import { loadOnlineHistory } from "@/lib/client/onlineStorage";
import { getReportHistory } from "@/lib/client/storage";
import type { BusinessCategory } from "@/lib/scoring/types";

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  avatar_url?: string | null;
};

export type UserReportSummary = {
  id: string;
  address: string | null;
  lat: number;
  lng: number;
  radiusKm: number;
  jenis?: BusinessCategory | string | null;
  topScore: number | null;
  confidenceLevel?: "Tinggi" | "Sedang" | "Rendah";
  createdAt: string;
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
  return parseAuthResponse<{ user: AuthUser }>(res);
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
  return parseAuthResponse<{ user: AuthUser }>(res);
}

export async function logoutUser(): Promise<{ ok: boolean }> {
  const res = await fetch("/api/auth/logout", {
    method: "POST",
    credentials: "same-origin",
  });
  return parseAuthResponse<{ ok: boolean }>(res);
}

export type SessionCheckResult =
  | { status: "authenticated"; user: AuthUser }
  | { status: "unauthenticated"; user: null }
  | { status: "unavailable"; user: null };

export async function fetchCurrentSession(): Promise<SessionCheckResult> {
  try {
    const res = await fetch("/api/auth/me", {
      method: "GET",
      credentials: "same-origin",
      cache: "no-store",
    });

    if (res.status === 401) {
      return { status: "unauthenticated", user: null };
    }
    if (res.status === 404 || res.status === 503) {
      return { status: "unavailable", user: null };
    }
    if (!res.ok) {
      return { status: "unauthenticated", user: null };
    }

    const data = (await res.json()) as { user?: AuthUser };
    if (data.user) {
      return { status: "authenticated", user: data.user };
    }
    return { status: "unauthenticated", user: null };
  } catch {
    return { status: "unavailable", user: null };
  }
}

export async function fetchUserReports(): Promise<UserReportSummary[] | null> {
  try {
    const res = await fetch("/api/reports", {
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

  const reports = await fetchUserReports();
  if (reports && reports.length > 0) return "/dashboard";
  if (getReportHistory().length > 0) return "/dashboard";
  if (loadOnlineHistory().length > 0) return "/dashboard";
  return "/planning";
}
