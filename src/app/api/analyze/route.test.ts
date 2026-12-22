import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";

describe("POST /api/analyze security", () => {
  it("rejects coordinates outside Indonesia with 422", async () => {
    const { POST } = await import("./route");
    const req = new NextRequest("http://localhost/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lat: 35.68, lng: 139.69, radiusKm: 1 }),
    });
    const res = await POST(req);
    expect(res.status).toBe(422);
    expect(await res.json()).toEqual({ error: "Lokasi di luar wilayah Indonesia" });
  });
});
