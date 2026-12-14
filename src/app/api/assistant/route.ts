import { NextResponse } from "next/server";
import {
  AssistantBodySchema,
  buildReportContext,
  generateAssistantReply,
} from "@/lib/ai/assistant";
import { consumeAiQuota } from "@/lib/ai/rateLimit";
import { handleApiError } from "@/lib/api/http";
import { getSessionUser } from "@/lib/auth/server";
import {
  checkReportAccess,
  getReportWithCompetitors,
  stripRawPois,
} from "@/lib/supabase/reports";

async function loadReportContext(
  reportId: string | undefined,
  userId: string | null,
): Promise<string | undefined> {
  if (!reportId) return undefined;
  const existing = await getReportWithCompetitors(reportId);
  if (!existing) return undefined;
  if (checkReportAccess(existing.report, userId) !== "ok") return undefined;
  return buildReportContext(existing.report.address, stripRawPois(existing.report.scores));
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const { messages, context } = AssistantBodySchema.parse(await request.json());

    const quotaExceeded = await consumeAiQuota(request, "assistant");
    if (quotaExceeded) {
      return quotaExceeded;
    }

    const { user } = await getSessionUser();
    const locale = context?.locale ?? (request.headers.get("x-locale") === "en" ? "en" : "id");
    const reportContext = await loadReportContext(context?.reportId, user?.id ?? null);
    const result = await generateAssistantReply(messages, {
      page: context?.page,
      reportContext,
      locale,
    });

    if (!result.available) {
      console.error("Assistant providers failed:", result.error);
      return NextResponse.json(
        {
          error:
            locale === "en"
              ? "AI Assistant is currently unavailable. Please try again shortly."
              : "Asisten AI sedang tidak tersedia. Coba lagi beberapa saat lagi.",
        },
        { status: 503 },
      );
    }

    return NextResponse.json({ reply: result.reply, provider: result.provider });
  } catch (error) {
    return handleApiError(error);
  }
}
