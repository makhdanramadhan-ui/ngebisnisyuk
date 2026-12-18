import { beforeEach, describe, expect, it, vi } from "vitest";

const mockTryConsumeQuota = vi.fn();
const mockFetchSerpApi = vi.fn();

vi.mock("@/lib/ai/rateLimit", () => ({
  tryConsumeQuota: (...args: unknown[]) => mockTryConsumeQuota(...args),
}));

vi.mock("@/lib/online/serpapi", () => ({
  isSerpApiConfigured: () => true,
  fetchSerpApiShoppingWithMeta: (...args: unknown[]) => mockFetchSerpApi(...args),
}));

describe("POST /api/online/analyze quota & provenance", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("falls back truthfully to benchmark when SerpAPI quota is exceeded", async () => {
    mockTryConsumeQuota.mockResolvedValueOnce(false);
    const { POST } = await import("./route");
    const req = new Request("http://localhost/api/online/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        businessIdea: "Powerbank 10.000mAh",
        nicheId: "aksesoris-gadget",
        platform: "keduanya",
        plannedPrice: 22000,
        hppPerUnit: 9500,
        useLiveSerpApi: true,
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    const json = (await res.json()) as {
      analysis: {
        liveStatus: string;
        dataSource: string;
        sourceQuality: string;
        measuredConfidence: string;
        verifiedCompetitorCount: number;
      };
    };
    expect(json.analysis.liveStatus).toBe("quota-exceeded");
    expect(json.analysis.dataSource).toBe("benchmark");
    expect(json.analysis.sourceQuality).toBe("verified-benchmark");
    expect(json.analysis.measuredConfidence).toBe("measured");
    expect(json.analysis.verifiedCompetitorCount).toBeGreaterThan(0);
    expect(mockFetchSerpApi).not.toHaveBeenCalled();
  });
});
