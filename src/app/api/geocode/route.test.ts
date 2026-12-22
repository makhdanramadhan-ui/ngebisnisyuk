import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockTryConsumeQuota = vi.fn();
const mockSearchNominatim = vi.fn();

vi.mock("@/lib/ai/rateLimit", () => ({
  tryConsumeQuota: (...args: unknown[]) => mockTryConsumeQuota(...args),
}));

vi.mock("@/lib/osm", () => ({
  searchNominatim: (...args: unknown[]) => mockSearchNominatim(...args),
}));

describe("GET /api/geocode security", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 429 and skips Nominatim when the geocode quota is exhausted", async () => {
    mockTryConsumeQuota.mockResolvedValueOnce(false);
    const { GET } = await import("./route");
    const res = await GET(new NextRequest("http://localhost/api/geocode?q=Indramayu"));
    expect(res.status).toBe(429);
    expect(mockSearchNominatim).not.toHaveBeenCalled();
  });

  it("returns 400 for an invalid query and skips Nominatim", async () => {
    mockTryConsumeQuota.mockResolvedValueOnce(true);
    const { GET } = await import("./route");
    const res = await GET(new NextRequest("http://localhost/api/geocode?q=a"));
    expect(res.status).toBe(400);
    expect(mockSearchNominatim).not.toHaveBeenCalled();
  });
});
