import { describe, expect, it } from "vitest";
import { safeEqual } from "./safeEqual";

describe("safeEqual", () => {
  it("accepts identical strings", () => {
    expect(safeEqual("Bearer abc123", "Bearer abc123")).toBe(true);
  });

  it("rejects different strings of the same length", () => {
    expect(safeEqual("Bearer abc123", "Bearer abc124")).toBe(false);
  });

  it("rejects different lengths without throwing", () => {
    expect(safeEqual("short", "a-much-longer-value")).toBe(false);
    expect(safeEqual("", "x")).toBe(false);
  });
});
