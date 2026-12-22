import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mockGetSupabaseAdmin = vi.fn();

vi.mock("@/lib/supabase/server", async () => {
  const actual =
    await vi.importActual<typeof import("@/lib/supabase/server")>("@/lib/supabase/server");
  return {
    ...actual,
    getSupabaseAdmin: (...args: unknown[]) => mockGetSupabaseAdmin(...args),
  };
});

describe("GET /api/cron/keepalive security", () => {
  const originalSecret = process.env.CRON_SECRET;

  beforeEach(() => {
    vi.clearAllMocks();
    process.env.CRON_SECRET = "test-cron-secret";
  });

  afterEach(() => {
    if (originalSecret === undefined) {
      delete process.env.CRON_SECRET;
    } else {
      process.env.CRON_SECRET = originalSecret;
    }
  });

  it("returns 401 without an Authorization header and never touches Supabase", async () => {
    const { GET } = await import("./route");
    const res = await GET(new NextRequest("http://localhost/api/cron/keepalive"));
    expect(res.status).toBe(401);
    expect(mockGetSupabaseAdmin).not.toHaveBeenCalled();
  });

  it("returns 401 for a wrong bearer token and never touches Supabase", async () => {
    const { GET } = await import("./route");
    const req = new NextRequest("http://localhost/api/cron/keepalive", {
      headers: { authorization: "Bearer wrong-secret" },
    });
    const res = await GET(req);
    expect(res.status).toBe(401);
    expect(mockGetSupabaseAdmin).not.toHaveBeenCalled();
  });

  it("returns 401 when CRON_SECRET is not configured", async () => {
    delete process.env.CRON_SECRET;
    const { GET } = await import("./route");
    const req = new NextRequest("http://localhost/api/cron/keepalive", {
      headers: { authorization: "Bearer undefined" },
    });
    const res = await GET(req);
    expect(res.status).toBe(401);
    expect(mockGetSupabaseAdmin).not.toHaveBeenCalled();
  });
});
