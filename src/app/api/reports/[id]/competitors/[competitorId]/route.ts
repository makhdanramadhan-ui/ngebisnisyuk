import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { handleApiError } from "@/lib/api/http";
import { getSessionUser } from "@/lib/auth/server";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import {
  checkReportAccess,
  getReportWithCompetitors,
  rescoreAndSaveReport,
} from "@/lib/supabase/reports";

const UuidSchema = z.string().uuid("ID kompetitor tidak valid");

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string; competitorId: string }> },
): Promise<NextResponse> {
  try {
    const { id, competitorId } = await context.params;
    const validCompetitorId = UuidSchema.parse(competitorId);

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
        { error: "Anda tidak memiliki izin untuk mengubah laporan ini" },
        { status: 403 },
      );
    }

    const existsInReport = existing.manualCompetitors.some((c) => c.id === validCompetitorId);
    if (!existsInReport) {
      return NextResponse.json({ error: "Kompetitor manual tidak ditemukan" }, { status: 404 });
    }

    const supabase = getSupabaseAdmin();
    const { error: deleteError } = await supabase
      .from("manual_competitors")
      .delete()
      .eq("id", validCompetitorId)
      .eq("report_id", id);

    if (deleteError) {
      throw new Error(`Failed to delete manual competitor: ${deleteError.message}`);
    }

    const remainingCompetitors = existing.manualCompetitors.filter(
      (c) => c.id !== validCompetitorId,
    );
    const scores = await rescoreAndSaveReport(existing.report, remainingCompetitors);

    return NextResponse.json({
      deletedId: validCompetitorId,
      scores,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
