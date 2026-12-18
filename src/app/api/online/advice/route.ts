import { NextResponse } from "next/server";
import { z } from "zod";
import { AdviceLocaleSchema } from "@/lib/ai/advisor";
import { consumeAiQuota } from "@/lib/ai/rateLimit";
import { handleApiError } from "@/lib/api/http";
import { generateOnlineBusinessAdvice } from "@/lib/online/advisor";
import { computeOnlineBreakEven } from "@/lib/online/engine";
import { OnlineBepInputSchema, type OnlineAnalysisResult } from "@/lib/online/types";

const OnlineAdviceBodySchema = z.object({
  analysis: z.object({
    id: z.string(),
    businessIdea: z.string().min(1),
    nicheId: z.string(),
    nicheLabel: z.string(),
    platform: z.enum(["shopee", "tokopedia", "keduanya"]),
    dataSource: z.enum(["serpapi", "hybrid", "benchmark"]),
    sourceQuality: z
      .enum([
        "live-verified",
        "verified-benchmark",
        "manual-only",
        "mixed",
        "illustrative-benchmark",
        "none",
      ])
      .optional(),
    measuredConfidence: z.enum(["measured", "partial", "illustrative", "none"]).optional(),
    verifiedCompetitorCount: z.number().int().nonnegative().optional(),
    illustrativeCompetitorCount: z.number().int().nonnegative().optional(),
    liveRequested: z.boolean().optional(),
    liveStatus: z
      .enum(["ok", "unconfigured", "quota-exceeded", "empty", "error", "not-requested"])
      .optional(),
    retrievedAt: z.string().max(40).nullable().optional(),
    diverifikasiPada: z.string(),
    plannedPrice: z.number(),
    hppPerUnit: z.number(),
    packingCostPerUnit: z.number(),
    adsPct: z.number(),
    marketplaceFeePct: z.number(),
    marketplaceFeePerUnit: z.number(),
    adsCostPerUnit: z.number(),
    netMarginPerUnit: z.number(),
    netMarginPct: z.number(),
    priceStats: z.object({
      min: z.number(),
      median: z.number(),
      avg: z.number(),
      max: z.number(),
      position: z.enum(["di-bawah-pasar", "kompetitif", "premium"]),
    }),
    hasMarketSample: z.boolean().optional(),
    score: z.number().nullable(),
    label: z.enum(["Berpeluang", "Sedang", "Ketat / Berisiko"]).nullable(),
    breakdown: z.object({
      marginScore: z.number(),
      priceScore: z.number().nullable(),
      competitionScore: z.number().nullable(),
      trendScore: z.number(),
    }),
    competitors: z.array(z.any()),
    permits: z.array(z.any()),
    createdAt: z.string(),
  }),
  bepInput: OnlineBepInputSchema.optional(),
  locale: AdviceLocaleSchema.optional(),
});

export async function POST(request: Request) {
  try {
    const body: unknown = await request.json();
    const parsed = OnlineAdviceBodySchema.parse(body);

    const quotaExceeded = await consumeAiQuota(request);
    if (quotaExceeded) {
      return quotaExceeded;
    }

    const bepResult = parsed.bepInput ? computeOnlineBreakEven(parsed.bepInput) : null;
    const locale = parsed.locale ?? (request.headers.get("x-locale") === "en" ? "en" : "id");
    const result = await generateOnlineBusinessAdvice(
      parsed.analysis as OnlineAnalysisResult,
      bepResult,
      locale,
    );

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
