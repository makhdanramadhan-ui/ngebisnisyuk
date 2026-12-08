import { NextResponse } from "next/server";
import { formatAuthUser, getSessionUser } from "@/lib/auth/server";

export const dynamic = "force-dynamic";

export async function GET(): Promise<NextResponse> {
  const { user, configured } = await getSessionUser();
  if (!configured) {
    return NextResponse.json({ error: "Autentikasi belum dikonfigurasi." }, { status: 503 });
  }
  if (!user) {
    return NextResponse.json({ error: "Autentikasi diperlukan." }, { status: 401 });
  }

  return NextResponse.json({ user: formatAuthUser(user) });
}
