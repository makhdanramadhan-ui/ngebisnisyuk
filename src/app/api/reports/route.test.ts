import { NextRequest } from "next/server";
import { describe, expect, it, vi } from "vitest";
import { handleApiError } from "@/lib/api/http";
import { toUserReportSummary } from "@/lib/supabase/reports";

const mockGetSessionUser = vi.fn();
const mockListReportsForUser = vi.fn();
const mockDeleteReportForUser = vi.fn();
const mockGetReportWithCompetitors = vi.fn();

vi.mock("@/lib/auth/server", () => ({
  getSessionUser: () => mockGetSessionUser(),
}));

vi.mock("@/lib/supabase/reports", async () => {
  const actual =
    await vi.importActual<typeof import("@/lib/supabase/reports")>("@/lib/supabase/reports");
  return {
    ...actual,
    listReportsForUser: (userId: string) => mockListReportsForUser(userId),
    deleteReportForUser: (reportId: string, userId: string) =>
      mockDeleteReportForUser(reportId, userId),
    getReportWithCompetitors: (reportId: string) => mockGetReportWithCompetitors(reportId),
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

  it("returns 403 when one user requests another user's report", async () => {
    mockGetReportWithCompetitors.mockResolvedValueOnce({
      report: { id: "rep-owned", user_id: "user-owner" },
      manualCompetitors: [],
    });
    mockGetSessionUser.mockResolvedValueOnce({
      user: { id: "user-intruder" },
      supabase: null,
      configured: true,
    });
    const { GET } = await import("./[id]/route");
    const res = await GET(new NextRequest("http://localhost/api/reports/rep-owned"), {
      params: Promise.resolve({ id: "rep-owned" }),
    });
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({
      error: "Anda tidak memiliki izin untuk mengakses laporan ini",
    });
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
        scores: {
          categories: [{ score: 74 }, { score: 88 }, { score: null }],
          confidence: { level: "Tinggi" },
        },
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
        title: null,
        address: "Jl. Sudirman, Jakarta",
        lat: -6.2,
        lng: 106.8,
        radiusKm: 1,
        jenis: "kuliner",
        topScore: 88,
        confidenceLevel: "Tinggi",
        isFavorite: false,
        isArchived: false,
        sourceReportId: null,
        osmMeta: null,
        createdAt: "2026-12-08T15:00:00.000Z",
        updatedAt: "2026-12-08T15:00:00.000Z",
      },
    ]);
    expect(mockListReportsForUser).toHaveBeenCalledWith("user-123");
  });
});

describe("DELETE /api/reports/[id]", () => {
  it("returns 401 when unauthenticated", async () => {
    mockGetSessionUser.mockResolvedValueOnce({ user: null, supabase: null, configured: true });
    const { DELETE } = await import("./[id]/route");
    const res = await DELETE(new NextRequest("http://localhost/api/reports/rep-1"), {
      params: Promise.resolve({ id: "rep-1" }),
    });
    expect(res.status).toBe(401);
  });

  it("returns 403 when deleting another user report", async () => {
    mockGetSessionUser.mockResolvedValueOnce({
      user: { id: "user-123" },
      supabase: null,
      configured: true,
    });
    mockDeleteReportForUser.mockResolvedValueOnce("forbidden");
    const { DELETE } = await import("./[id]/route");
    const res = await DELETE(new NextRequest("http://localhost/api/reports/rep-1"), {
      params: Promise.resolve({ id: "rep-1" }),
    });
    expect(res.status).toBe(403);
  });

  it("returns 200 when owner deletes their report", async () => {
    mockGetSessionUser.mockResolvedValueOnce({
      user: { id: "user-123" },
      supabase: null,
      configured: true,
    });
    mockDeleteReportForUser.mockResolvedValueOnce("deleted");
    const { DELETE } = await import("./[id]/route");
    const res = await DELETE(new NextRequest("http://localhost/api/reports/rep-1"), {
      params: Promise.resolve({ id: "rep-1" }),
    });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ deletedId: "rep-1" });
    expect(mockDeleteReportForUser).toHaveBeenCalledWith("rep-1", "user-123");
  });
});

describe("handleApiError", () => {
  it("returns 400 for malformed JSON SyntaxError", async () => {
    const res = handleApiError(new SyntaxError("Unexpected token"));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: "Format JSON tidak valid" });
  });
});
