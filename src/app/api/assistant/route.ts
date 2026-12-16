import { NextResponse } from "next/server";
import { AssistantRequestSchema, runAssistantTurn } from "@/lib/ai/assistant";
import { loadPlanBrief } from "@/lib/ai/planBrief";
import { consumeAiQuota } from "@/lib/ai/rateLimit";
import { handleApiError } from "@/lib/api/http";
import { getSessionUser } from "@/lib/auth/server";
import { loadAssistantSession, saveAssistantSession } from "@/lib/supabase/assistantSessions";

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const { message, context } = AssistantRequestSchema.parse(await request.json());
    const locale = context.locale ?? (request.headers.get("x-locale") === "en" ? "en" : "id");
    const en = locale === "en";

    const { user } = await getSessionUser();
    if (!user) {
      return NextResponse.json(
        {
          error: en ? "Please sign in to use the assistant." : "Masuk dulu untuk memakai asisten.",
        },
        { status: 401 },
      );
    }

    const brief = await loadPlanBrief(context.plan, user.id);
    if (!brief) {
      return NextResponse.json(
        {
          error: en
            ? "This plan is not saved to your account yet."
            : "Rencana ini belum tersimpan di akun Anda.",
        },
        { status: 404 },
      );
    }

    const quotaExceeded = await consumeAiQuota(request, "assistant");
    if (quotaExceeded) {
      return quotaExceeded;
    }

    const session = await loadAssistantSession(user.id, context.plan);
    const result = await runAssistantTurn({
      session,
      planNote: brief.note,
      message,
      locale,
    });

    if (!result.available) {
      console.error("Assistant providers failed:", result.error);
      return NextResponse.json(
        {
          error: en
            ? "AI Assistant is currently unavailable. Please try again shortly."
            : "Asisten AI sedang tidak tersedia. Coba lagi beberapa saat lagi.",
        },
        { status: 503 },
      );
    }

    await saveAssistantSession(user.id, context.plan, result.session);
    return NextResponse.json({
      reply: result.reply,
      provider: result.provider,
      hasMemory: result.session.summary.length > 0,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
