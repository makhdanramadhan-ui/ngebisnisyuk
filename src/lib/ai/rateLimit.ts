import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/server";

const WINDOW_MS = 60 * 60 * 1000;

export type QuotaScope = "advice" | "assistant" | "serpapi";

const QUOTA_LIMITS: Record<QuotaScope, () => number> = {
  advice: () => Number(process.env.AI_RATE_LIMIT_PER_HOUR ?? 10),
  assistant: () => Number(process.env.AI_ASSISTANT_RATE_LIMIT_PER_HOUR ?? 30),
  serpapi: () => Number(process.env.SERPAPI_RATE_LIMIT_PER_HOUR ?? 5),
};

function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || request.headers.get("x-real-ip")?.trim() || "unknown";
}

function hashIp(ip: string, scope: QuotaScope): string {
  const salt = process.env.IP_HASH_SALT ?? "ngebisnisyuk-default-salt";
  const scopedIp = scope === "advice" ? ip : `${scope}:${ip}`;
  return crypto.createHash("sha256").update(`${salt}:${scopedIp}`).digest("hex");
}

export async function tryConsumeQuota(request: Request, scope: QuotaScope): Promise<boolean> {
  const supabase = getSupabaseAdmin();
  const ipHash = hashIp(getClientIp(request), scope);

  const { count, error: countError } = await supabase
    .from("ai_usage")
    .select("*", { count: "exact", head: true })
    .eq("ip_hash", ipHash)
    .gte("created_at", new Date(Date.now() - WINDOW_MS).toISOString());

  if (countError) {
    throw new Error(`Failed to check ${scope} rate limit: ${countError.message}`);
  }

  if ((count ?? 0) >= QUOTA_LIMITS[scope]()) {
    return false;
  }

  const { error: usageError } = await supabase.from("ai_usage").insert({ ip_hash: ipHash });
  if (usageError) {
    throw new Error(`Failed to record ${scope} usage: ${usageError.message}`);
  }

  return true;
}

export async function consumeAiQuota(
  request: Request,
  scope: Exclude<QuotaScope, "serpapi"> = "advice",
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
