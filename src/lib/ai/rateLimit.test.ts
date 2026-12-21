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

describe("getClientIp", () => {
  it("prefers the platform header over a client-supplied X-Forwarded-For", async () => {
    const { getClientIp } = await import("./rateLimit");
    const headers = new Headers({
      "x-vercel-forwarded-for": "203.0.113.7",
      "x-forwarded-for": "6.6.6.6",
    });
    expect(getClientIp(headers, "production")).toBe("203.0.113.7");
  });

  it("ignores a spoofed X-Forwarded-For in production when no platform header exists", async () => {
    const { getClientIp } = await import("./rateLimit");
    const headers = new Headers({ "x-forwarded-for": "6.6.6.6" });
    expect(getClientIp(headers, "production")).toBe("unknown");
  });

  it("falls back to X-Forwarded-For outside production", async () => {
    const { getClientIp } = await import("./rateLimit");
    const headers = new Headers({ "x-forwarded-for": "10.0.0.5, 10.0.0.1" });
    expect(getClientIp(headers, "development")).toBe("10.0.0.5");
  });
});

describe("getIpHashSalt", () => {
  it("fails closed in production without a salt", async () => {
    const { getIpHashSalt } = await import("./rateLimit");
    expect(() => getIpHashSalt(undefined, "production")).toThrow(/IP_HASH_SALT/);
  });

  it("uses the configured salt", async () => {
    const { getIpHashSalt } = await import("./rateLimit");
    expect(getIpHashSalt("s3cret", "production")).toBe("s3cret");
  });

  it("allows a dev fallback outside production", async () => {
    const { getIpHashSalt } = await import("./rateLimit");
    expect(getIpHashSalt(undefined, "development")).toBeTruthy();
  });
});
