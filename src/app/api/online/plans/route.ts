import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { handleApiError } from "@/lib/api/http";
import { getSessionUser } from "@/lib/auth/server";
import {
  ONLINE_PLATFORMS,
  OnlineCompetitorSchema,
  type OnlineAnalysisResult,
} from "@/lib/online/types";
import {
  listOnlinePlansForUser,
  saveOnlinePlanForUser,
  toOnlinePlanSummary,
} from "@/lib/supabase/onlinePlans";

export const OnlineAnalysisSnapshotSchema = z.object({
  id: z.string().trim().min(1).max(64),
  businessIdea: z.string().trim().min(1).max(160),
  nicheId: z.string().trim().min(1).max(80),
  nicheLabel: z.string().trim().min(1).max(120),
  platform: z.enum(ONLINE_PLATFORMS),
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
  diverifikasiPada: z.string().trim().min(1).max(40),
  plannedPrice: z.number().finite().positive(),
  hppPerUnit: z.number().finite().nonnegative(),
  packingCostPerUnit: z.number().finite().nonnegative(),
  adsPct: z.number().finite().min(0).max(60),
  marketplaceFeePct: z.number().finite().min(0).max(50),
  marketplaceFeePerUnit: z.number().finite().nonnegative(),
  adsCostPerUnit: z.number().finite().nonnegative(),
  netMarginPerUnit: z.number().finite(),
  netMarginPct: z.number().finite(),
  priceStats: z.object({
    min: z.number().finite(),
    median: z.number().finite(),
    avg: z.number().finite(),
    max: z.number().finite(),
    position: z.enum(["di-bawah-pasar", "kompetitif", "premium"]),
  }),
  hasMarketSample: z.boolean().optional(),
  score: z.number().finite().nullable(),
  label: z.enum(["Berpeluang", "Sedang", "Ketat / Berisiko"]).nullable(),
  breakdown: z.object({
    marginScore: z.number().finite(),
    priceScore: z.number().finite().nullable(),
    competitionScore: z.number().finite().nullable(),
    trendScore: z.number().finite(),
  }),
  competitors: z.array(OnlineCompetitorSchema).max(50),
  permits: z.array(
    z.object({
      nama: z.string(),
      instansi: z.string(),
      wajib: z.boolean(),
      keterangan: z.string(),
      sumber: z.string(),
    }),
  ),
  createdAt: z.string().trim().min(1).max(64),
});

const SaveOnlinePlanSchema = z
  .object({
    analysis: OnlineAnalysisSnapshotSchema,
    title: z.string().trim().max(140).nullable().optional(),
    extras: z.record(z.string(), z.unknown()).optional(),
  })
  .strict();

export async function GET(request?: NextRequest): Promise<NextResponse> {
  try {
    const { user, configured } = await getSessionUser();
    if (!configured) {
      return NextResponse.json({ error: "Autentikasi belum dikonfigurasi." }, { status: 503 });
    }
    if (!user) {
      return NextResponse.json({ error: "Autentikasi diperlukan." }, { status: 401 });
    }

    const includeArchived = request?.nextUrl.searchParams.get("includeArchived") === "true";
    const plans = await listOnlinePlansForUser(user.id, { includeArchived });
    return NextResponse.json({ plans });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const { user, configured } = await getSessionUser();
    if (!configured) {
      return NextResponse.json({ error: "Autentikasi belum dikonfigurasi." }, { status: 503 });
    }
    if (!user) {
      return NextResponse.json({ error: "Autentikasi diperlukan." }, { status: 401 });
    }

    const body: unknown = await request.json();
    const parsed = SaveOnlinePlanSchema.parse(body);

    const outcome = await saveOnlinePlanForUser(user.id, {
      analysis: parsed.analysis as OnlineAnalysisResult,
      title: parsed.title,
      extras: parsed.extras,
    });

    if (outcome.status === "forbidden") {
      return NextResponse.json(
        { error: "ID rencana online sudah dimiliki akun lain." },
        { status: 403 },
      );
    }

    return NextResponse.json(
      {
        plan: toOnlinePlanSummary(outcome.plan),
        analysis: outcome.plan.analysis,
        extras: outcome.plan.extras,
      },
      { status: 201 },
    );
  } catch (error) {
    return handleApiError(error);
  }
}
