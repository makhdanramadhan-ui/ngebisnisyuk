import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "@/lib/api/http";
import { getReportWithCompetitors, stripRawPois } from "@/lib/supabase/reports";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    const data = await getReportWithCompetitors(id);

    if (!data) {
      return NextResponse.json({ error: "Laporan tidak ditemukan" }, { status: 404 });
    }

    return NextResponse.json({
      report: {
        id: data.report.id,
        lat: data.report.lat,
        lng: data.report.lng,
        radiusKm: data.report.radius_km,
        address: data.report.address,
        scores: stripRawPois(data.report.scores),
        businessPlan: data.report.business_plan,
        aiAdvice: data.report.ai_advice,
        createdAt: data.report.created_at,
      },
      manualCompetitors: data.manualCompetitors,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
