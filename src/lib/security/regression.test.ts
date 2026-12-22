import { describe, expect, it } from "vitest";
import { safeNextPath } from "@/lib/auth/server";
import { isSafeHttpUrl, isShopUrl } from "@/lib/online/types";
import { isWithinIndonesia } from "@/lib/scoring";

describe("security regression", () => {
  it("rejects script, data, and credential-bearing URLs", () => {
    expect(isSafeHttpUrl("javascript:alert(1)")).toBe(false);
    expect(isSafeHttpUrl("data:text/html,<script>alert(1)</script>")).toBe(false);
    expect(isSafeHttpUrl("https://user:pass@shopee.co.id/toko")).toBe(false);
    expect(isSafeHttpUrl("https://shopee.co.id/toko")).toBe(true);
  });

  it("rejects lookalike, plain-HTTP, and query-based shop URLs", () => {
    expect(isShopUrl("https://shopee.co.id.evil.example/toko", "Shopee")).toBe(false);
    expect(isShopUrl("http://shopee.co.id/toko", "Shopee")).toBe(false);
    expect(isShopUrl("https://shopee.co.id/search?keyword=hijab", "Shopee")).toBe(false);
    expect(isShopUrl("https://shopee.co.id/toko", "Shopee")).toBe(true);
  });

  it("blocks open-redirect targets in post-login next paths", () => {
    expect(safeNextPath("//evil.example")).toBe("/dashboard");
    expect(safeNextPath("https://evil.example")).toBe("/dashboard");
    expect(safeNextPath("/\\evil.example")).toBe("/dashboard");
    expect(safeNextPath("/laporan/abc")).toBe("/laporan/abc");
  });

  it("rejects coordinates outside Indonesia", () => {
    expect(isWithinIndonesia(35.68, 139.69)).toBe(false);
    expect(isWithinIndonesia(-11.01, 108.282)).toBe(false);
    expect(isWithinIndonesia(-6.4086, 108.282)).toBe(true);
  });
});
