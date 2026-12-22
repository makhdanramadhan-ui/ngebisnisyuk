import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockGetSessionUser = vi.fn();
const mockGetOnlinePlanForUser = vi.fn();
const mockUpdateOnlinePlanForUser = vi.fn();
const mockDeleteOnlinePlanForUser = vi.fn();
const mockListOnlinePlansForUser = vi.fn();
const mockSaveOnlinePlanForUser = vi.fn();

vi.mock("@/lib/auth/server", () => ({
  getSessionUser: (...args: unknown[]) => mockGetSessionUser(...args),
}));

vi.mock("@/lib/supabase/onlinePlans", () => ({
  getOnlinePlanForUser: (...args: unknown[]) => mockGetOnlinePlanForUser(...args),
  updateOnlinePlanForUser: (...args: unknown[]) => mockUpdateOnlinePlanForUser(...args),
  deleteOnlinePlanForUser: (...args: unknown[]) => mockDeleteOnlinePlanForUser(...args),
  listOnlinePlansForUser: (...args: unknown[]) => mockListOnlinePlansForUser(...args),
  saveOnlinePlanForUser: (...args: unknown[]) => mockSaveOnlinePlanForUser(...args),
  toOnlinePlanSummary: (row: unknown) => row,
}));

describe("GET /api/online/plans/[id] security", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 403 when a user requests another user's online plan", async () => {
    mockGetSessionUser.mockResolvedValueOnce({
      user: { id: "user-b" },
      supabase: null,
      configured: true,
    });
    mockGetOnlinePlanForUser.mockResolvedValueOnce({ status: "forbidden" });
    const { GET } = await import("./route");
    const res = await GET(new NextRequest("http://localhost/api/online/plans/plan-1"), {
      params: Promise.resolve({ id: "plan-1" }),
    });
    expect(res.status).toBe(403);
    expect(mockGetOnlinePlanForUser).toHaveBeenCalledWith("plan-1", "user-b");
  });
});
