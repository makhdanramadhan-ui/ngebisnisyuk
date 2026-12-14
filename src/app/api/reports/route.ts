import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "@/lib/api/http";
import { getSessionUser } from "@/lib/auth/server";
import { listReportsForUser } from "@/lib/supabase/reports";

export async function GET(request?: NextRequest): Promise<NextResponse> {
  try {
    const { user, configured } = await getSessionUser();
    if (!configured) {
      return NextResponse.json({ error: "Autentikasi belum dikonfigurasi." }, { status: 503 });
    }
    if (!user) {
      return NextResponse.json({ error: "Autentikasi diperlukan." }, { status: 401 });
    }

    const includeArchived = request?.nextUrl.searchParams.get("includeArchived") === "true";
    const reports = await listReportsForUser(user.id, { includeArchived });
    return NextResponse.json({ reports });
  } catch (error) {
    return handleApiError(error);
  }
}
