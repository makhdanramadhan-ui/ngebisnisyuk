import { describe, expect, it, vi } from "vitest";
import { toUserReportSummary } from "@/lib/supabase/reports";

const mockGetSessionUser = vi.fn();
const mockListReportsForUser = vi.fn();

vi.mock("@/lib/auth/server", () => ({
  getSessionUser: () => mockGetSessionUser(),
}));

vi.mock("@/lib/supabase/reports", async () => {
  const actual = await vi.importActual<typeof import("@/lib/supabase/reports")>(
    "@/lib/supabase/reports",
  );
  return {
    ...actual,
    listReportsForUser: (userId: string) => mockListReportsForUser(userId),
  };
});

describe("GET /api/reports", () => {
  it("returns 401 when unauthenticated", async () => {
    mockGetSessionUser.mockResolvedValueOnce({ user: null, supabase: null, configured: true });
    const { GET } = await import("./route");
    const res = await GET();
    expect(res.status).toBe(401);
  });

  it("returns 503 when auth is not configured", async () => {
    mockGetSessionUser.mockResolvedValueOnce({ user: null, supabase: null, configured: false });
    const { GET } = await import("./route");
    const res = await GET();
    expect(res.status).toBe(503);
  });

  it("returns user reports when authenticated", async () => {
    mockGetSessionUser.mockResolvedValueOnce({
      user: { id: "user-123" },
      supabase: null,
      configured: true,
    });
    const sample = [
      toUserReportSummary({
        id: "rep-1",
        address: "Jl. Sudirman, Jakarta",
        lat: -6.2,
        lng: 106.8,
        radius_km: 1,
        business_plan: { jenis: "kuliner" },
        scores: { categories: [{ score: 74 }, { score: 88 }, { score: null }] },
        created_at: "2026-12-08T15:00:00.000Z",
      }),
    ];
    mockListReportsForUser.mockResolvedValueOnce(sample);

    const { GET } = await import("./route");
    const res = await GET();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.reports).toEqual([
      {
        id: "rep-1",
        address: "Jl. Sudirman, Jakarta",
        lat: -6.2,
        lng: 106.8,
        radiusKm: 1,
        jenis: "kuliner",
        topScore: 88,
        createdAt: "2026-12-08T15:00:00.000Z",
      },
    ]);
    expect(mockListReportsForUser).toHaveBeenCalledWith("user-123");
  });
});
