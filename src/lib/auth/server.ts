import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import type { NextRequest } from "next/server";

export class AuthLookupError extends Error {
  constructor(message = "Gagal memverifikasi sesi autentikasi") {
    super(message);
    this.name = "AuthLookupError";
  }
}

export type SupabaseAuthEnv = {
  url: string;
  anonKey: string;
};

export type AuthUserPayload = {
  id: string;
  name: string;
  email: string;
  avatar_url: string | null;
};

export function readSupabaseAuthEnv(): SupabaseAuthEnv | null {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL)?.trim();
  const anonKey = (
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? process.env.SUPABASE_PUBLISHABLE_KEY
  )?.trim();

  if (!url || !anonKey) {
    return null;
  }

  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }
  } catch {
    return null;
  }

  return { url, anonKey };
}

export async function createAuthCookieClient(env: SupabaseAuthEnv): Promise<SupabaseClient> {
  const store = await cookies();
  return createServerClient(env.url, env.anonKey, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (cookiesToSet) => {
        for (const { name, value, options } of cookiesToSet) {
          store.set(name, value, options);
        }
      },
    },
  });
}

export function safeNextPath(value: string | null | undefined, fallback = "/dashboard"): string {
  if (!value) return fallback;
  const trimmed = value.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) return fallback;
  if (trimmed.includes("\\") || /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) return fallback;
  return trimmed;
}

function expectedOrigin(req: NextRequest): string {
  const host = req.headers.get("host");
  if (!host) return req.nextUrl.origin;
  const forwarded = req.headers.get("x-forwarded-proto");
  const protocol = forwarded
    ? forwarded.split(",")[0].trim()
    : req.nextUrl.protocol.replace(/:$/, "");
  return `${protocol}://${host}`;
}

export function isSameOriginRequest(req: NextRequest): boolean {
  const origin = req.headers.get("origin");
  if (origin) {
    return origin === expectedOrigin(req);
  }
  const site = req.headers.get("sec-fetch-site");
  return site === "same-origin" || site === "none" || site === null;
}

function readHttpsUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? value : null;
  } catch {
    return null;
  }
}

export function formatAuthUser(user: User): AuthUserPayload {
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const rawName = meta.full_name ?? meta.name;
  const metaName = typeof rawName === "string" ? rawName.trim() : "";
  const email = user.email ?? "";
  const name = metaName || email || "Pengguna";
  const avatar_url = readHttpsUrl(meta.avatar_url ?? meta.picture);

  return {
    id: user.id,
    name,
    email,
    avatar_url,
  };
}

export async function getSessionUser(): Promise<{
  user: User | null;
  supabase: SupabaseClient | null;
  configured: boolean;
}> {
  const env = readSupabaseAuthEnv();
  if (!env) {
    return { user: null, supabase: null, configured: false };
  }

  const store = await cookies();
  const hasSessionCookie = store
    .getAll()
    .some((cookie) => cookie.name.startsWith("sb-") && cookie.name.includes("auth-token"));

  if (!hasSessionCookie) {
    return { user: null, supabase: null, configured: true };
  }

  const supabase = await createAuthCookieClient(env);
  const { data, error } = await supabase.auth.getUser();
  if (error) {
    const status = (error as { status?: number }).status;
    if (status === 401 || status === 403 || error.name === "AuthSessionMissingError") {
      return { user: null, supabase, configured: true };
    }
    throw new AuthLookupError(`Gagal memverifikasi sesi: ${error.message}`);
  }
  if (!data.user) {
    return { user: null, supabase, configured: true };
  }

  return { user: data.user, supabase, configured: true };
}
