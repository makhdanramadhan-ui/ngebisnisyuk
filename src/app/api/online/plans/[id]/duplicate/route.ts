import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "@/lib/api/http";
import { getSessionUser } from "@/lib/auth/server";
import { duplicateOnlinePlanForUser, toOnlinePlanSummary } from "@/lib/supabase/onlinePlans";

export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    const { user, configured } = await getSessionUser();
    if (!configured) {
      return NextResponse.json({ error: "Autentikasi belum dikonfigurasi." }, { status: 503 });
    }
    if (!user) {
      return NextResponse.json({ error: "Autentikasi diperlukan." }, { status: 401 });
    }

    const { id } = await context.params;
    const outcome = await duplicateOnlinePlanForUser(id, user.id);

    if (outcome.status !== "duplicated") {
      if (outcome.status === "not_found") {
        return NextResponse.json({ error: "Rencana online tidak ditemukan" }, { status: 404 });
      }
      return NextResponse.json(
        { error: "Anda tidak memiliki izin untuk menduplikasi rencana online ini" },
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
