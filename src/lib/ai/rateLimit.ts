import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/server";

const WINDOW_MS = 60 * 60 * 1000;

function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || request.headers.get("x-real-ip")?.trim() || "unknown";
}

function hashIp(ip: string, scope: AiQuotaScope): string {
  const salt = process.env.IP_HASH_SALT ?? "ngebisnisyuk-default-salt";
  const scopedIp = scope === "advice" ? ip : `${scope}:${ip}`;
  return crypto.createHash("sha256").update(`${salt}:${scopedIp}`).digest("hex");
}

export type AiQuotaScope = "advice" | "assistant";

export async function consumeAiQuota(
  request: Request,
  scope: AiQuotaScope = "advice",
): Promise<NextResponse | null> {
  const supabase = getSupabaseAdmin();
  const ipHash = hashIp(getClientIp(request), scope);
  const limit =
    scope === "assistant"
      ? Number(process.env.AI_ASSISTANT_RATE_LIMIT_PER_HOUR ?? 30)
      : Number(process.env.AI_RATE_LIMIT_PER_HOUR ?? 10);

  const { count, error: countError } = await supabase
    .from("ai_usage")
    .select("*", { count: "exact", head: true })
    .eq("ip_hash", ipHash)
    .gte("created_at", new Date(Date.now() - WINDOW_MS).toISOString());

  if (countError) {
    throw new Error(`Failed to check AI rate limit: ${countError.message}`);
  }

  if ((count ?? 0) >= limit) {
    return NextResponse.json(
      { error: `Batas pemakaian AI tercapai (maks ${limit} kali/jam). Coba lagi nanti.` },
      { status: 429 },
    );
  }

  const { error: usageError } = await supabase.from("ai_usage").insert({ ip_hash: ipHash });
  if (usageError) {
    throw new Error(`Failed to record AI usage: ${usageError.message}`);
  }

  return null;
}
