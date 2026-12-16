import { NextResponse, type NextRequest } from "next/server";
import { PlanRefSchema, type PlanRef } from "@/lib/ai/assistant";
import { loadPlanBrief } from "@/lib/ai/planBrief";
import { handleApiError } from "@/lib/api/http";
import { getSessionUser } from "@/lib/auth/server";
import { deleteAssistantSession, loadAssistantSession } from "@/lib/supabase/assistantSessions";

const DISPLAY_LIMIT = 100;

type Authorized = { userId: string; plan: PlanRef; title: string };

async function authorize(request: NextRequest): Promise<Authorized | NextResponse> {
  const plan = PlanRefSchema.parse({
    type: request.nextUrl.searchParams.get("planType"),
    id: request.nextUrl.searchParams.get("planId"),
  });
  const { user } = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Autentikasi diperlukan." }, { status: 401 });
  }
  const brief = await loadPlanBrief(plan, user.id);
  if (!brief) {
    return NextResponse.json({ error: "Rencana tidak ditemukan." }, { status: 404 });
  }
  return { userId: user.id, plan, title: brief.title };
}

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const auth = await authorize(request);
    if (auth instanceof NextResponse) return auth;

    const session = await loadAssistantSession(auth.userId, auth.plan);
    return NextResponse.json({
      planTitle: auth.title,
      messages: session.messages
        .slice(-DISPLAY_LIMIT)
        .map(({ role, content }) => ({ role, content })),
      hasMemory: session.summary.length > 0,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: NextRequest): Promise<NextResponse> {
  try {
    const auth = await authorize(request);
    if (auth instanceof NextResponse) return auth;

    await deleteAssistantSession(auth.userId, auth.plan);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
