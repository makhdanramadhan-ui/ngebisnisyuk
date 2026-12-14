import { beforeEach, describe, expect, it, vi } from "vitest";

const mockRpc = vi.fn();

vi.mock("@/lib/supabase/server", () => ({
  getSupabaseAdmin: () => ({
    rpc: mockRpc,
  }),
}));

describe("atomic rate limiting", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("calls consume_quota RPC atomically and returns true when allowed", async () => {
    mockRpc.mockResolvedValueOnce({ data: true, error: null });
    const { tryConsumeQuota } = await import("./rateLimit");
    const req = new Request("http://localhost/api/online/analyze", {
      headers: { "x-forwarded-for": "203.0.113.5" },
    });

    const allowed = await tryConsumeQuota(req, "serpapi");
    expect(allowed).toBe(true);
    expect(mockRpc).toHaveBeenCalledTimes(1);
    expect(mockRpc).toHaveBeenCalledWith("consume_quota", {
      p_ip_hash: expect.any(String),
      p_limit: 5,
      p_window_seconds: 3600,
    });
  });

  it("returns 429 from consumeAiQuota when atomic RPC denies quota", async () => {
    mockRpc.mockResolvedValueOnce({ data: false, error: null });
    const { consumeAiQuota } = await import("./rateLimit");
    const req = new Request("http://localhost/api/assistant", {
      headers: { "x-real-ip": "198.51.100.10" },
    });

    const res = await consumeAiQuota(req, "assistant");
    expect(res).not.toBeNull();
    expect(res?.status).toBe(429);
  });
});
