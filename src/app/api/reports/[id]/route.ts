import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "@/lib/api/http";
import { getSessionUser } from "@/lib/auth/server";
import {
  deleteReportForUser,
  getReportWithCompetitors,
  stripRawPois,
} from "@/lib/supabase/reports";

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

export async function DELETE(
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
    const outcome = await deleteReportForUser(id, user.id);

    if (outcome === "not_found") {
      return NextResponse.json({ error: "Laporan tidak ditemukan" }, { status: 404 });
    }
    if (outcome === "forbidden") {
      return NextResponse.json(
        { error: "Anda tidak memiliki izin untuk menghapus laporan ini" },
        { status: 403 },
      );
    }

    return NextResponse.json({ deletedId: id });
  } catch (error) {
    return handleApiError(error);
  }
}
