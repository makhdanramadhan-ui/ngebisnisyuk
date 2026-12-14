import { NextRequest, NextResponse } from "next/server";
import {
  AdviceBodySchema,
  buildAiPayload,
  generateBusinessAdvice,
  type BusinessPlanInput,
} from "@/lib/ai/advisor";
import { consumeAiQuota } from "@/lib/ai/rateLimit";
import { handleApiError } from "@/lib/api/http";
import { getSessionUser } from "@/lib/auth/server";
import { computeBreakEven } from "@/lib/finance/breakEven";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import {
  checkReportAccess,
  getReportWithCompetitors,
  stripRawPois,
} from "@/lib/supabase/reports";

function sameBusinessPlan(a: BusinessPlanInput | null, b: BusinessPlanInput | undefined): boolean {
  if (!b) return true;
  return (
    (a?.jenis ?? undefined) === b.jenis &&
    (a?.modal ?? undefined) === b.modal &&
    (a?.target ?? undefined) === b.target
  );
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    let body: unknown = undefined;
    const rawBody = await request.text();
    if (rawBody.trim().length > 0) {
      body = JSON.parse(rawBody);
    }
    const parsedBody = AdviceBodySchema.parse(body);

    const hasBusinessPlanFields =
      parsedBody !== undefined &&
      (parsedBody.jenis !== undefined ||
        parsedBody.modal !== undefined ||
        parsedBody.target !== undefined);

    const parsedPlan: BusinessPlanInput | undefined = hasBusinessPlanFields
      ? {
          jenis: parsedBody.jenis,
          modal: parsedBody.modal,
          target: parsedBody.target,
        }
      : undefined;

    const simulasiResult = parsedBody?.simulasi ? computeBreakEven(parsedBody.simulasi) : undefined;

    const existing = await getReportWithCompetitors(id);
    if (!existing) {
      return NextResponse.json({ error: "Laporan tidak ditemukan" }, { status: 404 });
    }

    const { user } = await getSessionUser();
    const access = checkReportAccess(existing.report, user?.id ?? null);
    if (access === "unauthorized") {
      return NextResponse.json({ error: "Autentikasi diperlukan." }, { status: 401 });
    }
    if (access === "forbidden") {
      return NextResponse.json(
        { error: "Anda tidak memiliki izin untuk mengakses laporan ini" },
        { status: 403 },
      );
    }

    const { report } = existing;

    const requestedLocale = parsedBody?.locale ?? (request.headers.get("x-locale") === "en" ? "en" : "id");
    const cachedLocale = (report.ai_advice as { locale?: string } | null)?.locale;
    if (
      !simulasiResult &&
      report.ai_advice &&
      sameBusinessPlan(report.business_plan, parsedPlan) &&
      (!cachedLocale || cachedLocale === requestedLocale)
    ) {
      return NextResponse.json({
        available: true,
        provider: "cache",
        cached: true,
        advice: report.ai_advice,
      });
    }

    const quotaExceeded = await consumeAiQuota(request);
    if (quotaExceeded) {
      return quotaExceeded;
    }

    const supabase = getSupabaseAdmin();

    const effectivePlan = parsedPlan ?? report.business_plan ?? undefined;
    const publicScores = stripRawPois(report.scores);
    const aiPayload = buildAiPayload(report.address, publicScores, effectivePlan, simulasiResult);
    const result = await generateBusinessAdvice(aiPayload, requestedLocale);

    if (result.available && !simulasiResult) {
      await supabase
        .from("reports")
        .update({
          ai_advice: result.advice,
          business_plan: effectivePlan ?? null,
        })
        .eq("id", id);
    }

    return NextResponse.json({
      available: result.available,
      provider: result.provider,
      cached: false,
      advice: result.advice,
      error: result.available ? undefined : result.error,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
