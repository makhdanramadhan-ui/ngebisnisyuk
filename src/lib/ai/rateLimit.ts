import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/server";

const WINDOW_MS = 60 * 60 * 1000;

export type QuotaScope = "advice" | "assistant" | "serpapi" | "geocode";

const QUOTA_LIMITS: Record<QuotaScope, () => number> = {
  advice: () => Number(process.env.AI_RATE_LIMIT_PER_HOUR ?? 10),
  assistant: () => Number(process.env.AI_ASSISTANT_RATE_LIMIT_PER_HOUR ?? 30),
  serpapi: () => Number(process.env.SERPAPI_RATE_LIMIT_PER_HOUR ?? 5),
  geocode: () => Number(process.env.GEOCODE_RATE_LIMIT_PER_HOUR ?? 60),
};

/**
 * Resolve the caller IP for rate limiting.
 *
 * `X-Forwarded-For` is a plain request header: any client can send `X-Forwarded-For: 1.2.3.4`
 * with a fresh value per request and get a new quota bucket every time. In production only headers
 * the hosting platform sets itself are trusted. XFF is a development-only fallback.
 */
export function getClientIp(headers: Headers, env: string | undefined = process.env.NODE_ENV): string {
  const platformIp =
    headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() ||
    headers.get("x-real-ip")?.trim();
  if (platformIp) {
    return platformIp;
  }
  if (env !== "production") {
    return headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  }
  return "unknown";
}

/**
 * Fail closed: in production a missing salt is a deployment error, not a reason to fall back to a
 * public constant that would make the IP hashes reversible by anyone who reads the source.
 */
export function getIpHashSalt(
  salt: string | undefined = process.env.IP_HASH_SALT,
  env: string | undefined = process.env.NODE_ENV,
): string {
  if (salt) {
    return salt;
  }
  if (env === "production") {
    throw new Error("IP_HASH_SALT is required in production");
  }
  return "ngebisnisyuk-dev-salt";
}

function hashIp(ip: string, scope: QuotaScope): string {
  const salt = getIpHashSalt();
  const scopedIp = scope === "advice" ? ip : `${scope}:${ip}`;
  return crypto.createHash("sha256").update(`${salt}:${scopedIp}`).digest("hex");
}

export async function tryConsumeQuota(request: Request, scope: QuotaScope): Promise<boolean> {
  const supabase = getSupabaseAdmin();
  const ipHash = hashIp(getClientIp(request.headers), scope);
  const limit = QUOTA_LIMITS[scope]();

  if (!Number.isFinite(limit) || limit <= 0) {
    return false;
  }

  const { data, error } = await supabase.rpc("consume_quota", {
    p_ip_hash: ipHash,
    p_limit: Math.floor(limit),
    p_window_seconds: Math.floor(WINDOW_MS / 1000),
  });

  if (error) {
    throw new Error(`Failed to consume ${scope} rate limit: ${error.message}`);
  }

  return Boolean(data);
}

export async function consumeAiQuota(
  request: Request,
  scope: Extract<QuotaScope, "advice" | "assistant"> = "advice",
): Promise<NextResponse | null> {
  if (await tryConsumeQuota(request, scope)) {
    return null;
  }

  return NextResponse.json(
    {
      error: `Batas pemakaian AI tercapai (maks ${QUOTA_LIMITS[scope]()} kali/jam). Coba lagi nanti.`,
    },
    { status: 429 },
  );
}
