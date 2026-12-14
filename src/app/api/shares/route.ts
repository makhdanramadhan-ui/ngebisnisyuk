import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { handleApiError } from "@/lib/api/http";
import { getSessionUser } from "@/lib/auth/server";
import {
  createShareSnapshotForUser,
  listSharesForUser,
  type SharePlanType,
} from "@/lib/supabase/shares";

const CreateShareSchema = z
  .object({
    planType: z.enum(["offline", "online"]),
    sourceId: z.string().trim().min(1).max(64),
  })
  .strict();

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const { user, configured } = await getSessionUser();
    if (!configured) {
      return NextResponse.json({ error: "Autentikasi belum dikonfigurasi." }, { status: 503 });
    }
    if (!user) {
      return NextResponse.json({ error: "Autentikasi diperlukan." }, { status: 401 });
    }

    const planTypeParam = request.nextUrl.searchParams.get("planType");
    const sourceId = request.nextUrl.searchParams.get("sourceId") ?? undefined;
    const planType: SharePlanType | undefined =
      planTypeParam === "offline" || planTypeParam === "online" ? planTypeParam : undefined;

    const shares = await listSharesForUser(user.id, { planType, sourceId });
    return NextResponse.json({
      shares: shares.map((s) => ({
        ...s,
        url: `/share/${s.token}`,
      })),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const { user, configured } = await getSessionUser();
    if (!configured) {
      return NextResponse.json({ error: "Autentikasi belum dikonfigurasi." }, { status: 503 });
    }
    if (!user) {
      return NextResponse.json({ error: "Autentikasi diperlukan." }, { status: 401 });
    }

    const body: unknown = await request.json();
    const parsed = CreateShareSchema.parse(body);

    const outcome = await createShareSnapshotForUser(user.id, parsed.planType, parsed.sourceId);

    if (outcome.status !== "created") {
      if (outcome.status === "not_found") {
        return NextResponse.json({ error: "Laporan atau rencana tidak ditemukan" }, { status: 404 });
      }
      return NextResponse.json(
        { error: "Anda hanya dapat membagikan laporan milik akun Anda sendiri" },
        { status: 403 },
      );
    }

    return NextResponse.json(
      {
        share: {
          ...outcome.share,
          url: `/share/${outcome.share.token}`,
        },
      },
      { status: 201 },
    );
  } catch (error) {
    return handleApiError(error);
  }
}
