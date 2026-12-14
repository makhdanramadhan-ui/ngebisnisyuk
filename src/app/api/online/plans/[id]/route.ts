import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { handleApiError } from "@/lib/api/http";
import { getSessionUser } from "@/lib/auth/server";
import type { OnlineAnalysisResult } from "@/lib/online/types";
import {
  deleteOnlinePlanForUser,
  getOnlinePlanForUser,
  toOnlinePlanSummary,
  updateOnlinePlanForUser,
} from "@/lib/supabase/onlinePlans";
import { OnlineAnalysisSnapshotSchema } from "../route";

const PatchOnlinePlanSchema = z
  .object({
    title: z.string().trim().max(140).nullable().optional(),
    isFavorite: z.boolean().optional(),
    isArchived: z.boolean().optional(),
    analysis: OnlineAnalysisSnapshotSchema.optional(),
    extras: z.record(z.string(), z.unknown()).optional(),
  })
  .strict();

export async function GET(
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
    const outcome = await getOnlinePlanForUser(id, user.id);

    if (outcome.status !== "ok") {
      if (outcome.status === "not_found") {
        return NextResponse.json({ error: "Rencana online tidak ditemukan" }, { status: 404 });
      }
      return NextResponse.json(
        { error: "Anda tidak memiliki izin untuk mengakses rencana online ini" },
        { status: 403 },
      );
    }

    return NextResponse.json({
      plan: toOnlinePlanSummary(outcome.plan),
      analysis: outcome.plan.analysis,
      extras: outcome.plan.extras,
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
    const patch = PatchOnlinePlanSchema.parse(body);
    const { id } = await context.params;
    const outcome = await updateOnlinePlanForUser(id, user.id, {
      ...patch,
      analysis: patch.analysis as OnlineAnalysisResult | undefined,
    });

    if (outcome.status !== "updated") {
      if (outcome.status === "not_found") {
        return NextResponse.json({ error: "Rencana online tidak ditemukan" }, { status: 404 });
      }
      return NextResponse.json(
        { error: "Anda tidak memiliki izin untuk mengubah rencana online ini" },
        { status: 403 },
      );
    }

    return NextResponse.json({
      plan: toOnlinePlanSummary(outcome.plan),
      analysis: outcome.plan.analysis,
      extras: outcome.plan.extras,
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
    const outcome = await deleteOnlinePlanForUser(id, user.id);

    if (outcome === "not_found") {
      return NextResponse.json({ error: "Rencana online tidak ditemukan" }, { status: 404 });
    }
    if (outcome === "forbidden") {
      return NextResponse.json(
        { error: "Anda tidak memiliki izin untuk menghapus rencana online ini" },
        { status: 403 },
      );
    }

    return NextResponse.json({ deletedId: id });
  } catch (error) {
    return handleApiError(error);
  }
}
