import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "@/lib/api/http";
import { getSessionUser } from "@/lib/auth/server";
import { getPublicShareByToken, revokeShareForUser } from "@/lib/supabase/shares";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ token: string }> },
): Promise<NextResponse> {
  try {
    const { token } = await context.params;
    const outcome = await getPublicShareByToken(token);

    if (outcome.status !== "ok") {
      if (outcome.status === "not_found") {
        return NextResponse.json({ error: "Tautan berbagi tidak ditemukan" }, { status: 404 });
      }
      return NextResponse.json(
        { error: "Tautan berbagi ini telah dicabut oleh pemiliknya" },
        { status: 410 },
      );
    }

    return NextResponse.json({ share: outcome.share });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ token: string }> },
): Promise<NextResponse> {
  try {
    const { user, configured } = await getSessionUser();
    if (!configured) {
      return NextResponse.json({ error: "Autentikasi belum dikonfigurasi." }, { status: 503 });
    }
    if (!user) {
      return NextResponse.json({ error: "Autentikasi diperlukan." }, { status: 401 });
    }

    const { token } = await context.params;
    const outcome = await revokeShareForUser(token, user.id);

    if (outcome === "not_found") {
      return NextResponse.json({ error: "Tautan berbagi tidak ditemukan" }, { status: 404 });
    }
    if (outcome === "forbidden") {
      return NextResponse.json(
        { error: "Anda tidak memiliki izin untuk mencabut tautan ini" },
        { status: 403 },
      );
    }

    return NextResponse.json({ revokedToken: token });
  } catch (error) {
    return handleApiError(error);
  }
}
