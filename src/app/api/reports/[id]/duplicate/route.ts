import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "@/lib/api/http";
import { getSessionUser } from "@/lib/auth/server";
import { duplicateReportForUser, toUserReportSummary } from "@/lib/supabase/reports";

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
    const outcome = await duplicateReportForUser(id, user.id);

    if (outcome.status !== "duplicated") {
      if (outcome.status === "not_found") {
        return NextResponse.json({ error: "Laporan tidak ditemukan" }, { status: 404 });
      }
      return NextResponse.json(
        { error: "Anda tidak memiliki izin untuk menduplikasi laporan ini" },
        { status: 403 },
      );
    }

    return NextResponse.json({ report: toUserReportSummary(outcome.report) }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
