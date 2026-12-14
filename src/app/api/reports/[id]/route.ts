import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { handleApiError } from "@/lib/api/http";
import { getSessionUser } from "@/lib/auth/server";
import {
  checkReportAccess,
  deleteReportForUser,
  getReportWithCompetitors,
  stripRawPois,
  updateReportForUser,
} from "@/lib/supabase/reports";

const PatchReportSchema = z
  .object({
    title: z.string().trim().max(140).nullable().optional(),
    isFavorite: z.boolean().optional(),
    isArchived: z.boolean().optional(),
    extras: z.record(z.string(), z.unknown()).optional(),
  })
  .strict();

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

    const { user } = await getSessionUser();
    const access = checkReportAccess(data.report, user?.id ?? null);
    if (access === "unauthorized") {
      return NextResponse.json({ error: "Autentikasi diperlukan." }, { status: 401 });
    }
    if (access === "forbidden") {
      return NextResponse.json(
        { error: "Anda tidak memiliki izin untuk mengakses laporan ini" },
        { status: 403 },
      );
    }

    return NextResponse.json({
      report: {
        id: data.report.id,
        title: data.report.title ?? null,
        isFavorite: Boolean(data.report.is_favorite),
        isArchived: Boolean(data.report.is_archived),
        sourceReportId: data.report.source_report_id ?? null,
        extras: data.report.extras ?? {},
        osmMeta: data.report.osm_meta ?? null,
        lat: data.report.lat,
        lng: data.report.lng,
        radiusKm: data.report.radius_km,
        address: data.report.address,
        scores: stripRawPois(data.report.scores),
        businessPlan: data.report.business_plan,
        aiAdvice: data.report.ai_advice,
        createdAt: data.report.created_at,
        updatedAt: data.report.updated_at ?? data.report.created_at,
      },
      manualCompetitors: data.manualCompetitors,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  request: NextRequest,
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

    const body: unknown = await request.json();
    const patch = PatchReportSchema.parse(body);
    const { id } = await context.params;
    const outcome = await updateReportForUser(id, user.id, patch);

    if (outcome.status !== "updated") {
      if (outcome.status === "not_found") {
        return NextResponse.json({ error: "Laporan tidak ditemukan" }, { status: 404 });
      }
      return NextResponse.json(
        { error: "Anda tidak memiliki izin untuk mengubah laporan ini" },
        { status: 403 },
      );
    }

    return NextResponse.json({
      report: {
        id: outcome.report.id,
        title: outcome.report.title ?? null,
        isFavorite: Boolean(outcome.report.is_favorite),
        isArchived: Boolean(outcome.report.is_archived),
        sourceReportId: outcome.report.source_report_id ?? null,
        extras: outcome.report.extras ?? {},
        updatedAt: outcome.report.updated_at ?? outcome.report.created_at,
      },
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
