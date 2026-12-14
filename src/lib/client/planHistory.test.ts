import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { setStorageAccountScope } from "@/lib/client/accountScope";
import { saveOnlineHistory } from "@/lib/client/onlineStorage";
import {
  getLocalPlansSnapshot,
  getServerLocalPlans,
  parsePlanParam,
  planHref,
} from "@/lib/client/planHistory";
import { saveReportHistoryItem } from "@/lib/client/storage";
import type { OnlineAnalysisResult } from "@/lib/online/types";

class MemoryStorage implements Storage {
  private store = new Map<string, string>();

  get length(): number {
    return this.store.size;
  }

  clear(): void {
    this.store.clear();
  }

  getItem(key: string): string | null {
    return this.store.get(key) ?? null;
  }

  key(index: number): string | null {
    return [...this.store.keys()][index] ?? null;
  }

  removeItem(key: string): void {
    this.store.delete(key);
  }

  setItem(key: string, value: string): void {
    this.store.set(key, value);
  }
}

describe("planHistory", () => {
  const originalWindow = globalThis.window;

  beforeEach(() => {
    setStorageAccountScope(null);
    const localStorage = new MemoryStorage();
    Object.defineProperty(globalThis, "window", {
      value: {
        localStorage,
        addEventListener: () => {},
        removeEventListener: () => {},
      },
      configurable: true,
      writable: true,
    });
  });

  afterEach(() => {
    if (originalWindow === undefined) {
      Reflect.deleteProperty(globalThis, "window");
    } else {
      Object.defineProperty(globalThis, "window", {
        value: originalWindow,
        configurable: true,
        writable: true,
      });
    }
  });

  it("returns a referentially stable empty snapshot matching server snapshot", () => {
    const first = getLocalPlansSnapshot();
    const second = getLocalPlansSnapshot();

    expect(first).toEqual([]);
    expect(Object.is(first, second)).toBe(true);
    expect(Object.is(first, getServerLocalPlans())).toBe(true);
  });

  it("caches non-empty snapshots until localStorage changes and isolates account scopes", () => {
    saveReportHistoryItem({
      reportId: "rep-1",
      address: "Jl. Sudirman No. 1",
      lat: -6.2,
      lng: 106.8,
      radiusKm: 1,
      category: "kafe",
      topScore: 78,
      confidenceLevel: "Tinggi",
      createdAt: "2026-12-10T10:00:00.000Z",
    });

    const first = getLocalPlansSnapshot();
    const second = getLocalPlansSnapshot();

    expect(first).toHaveLength(1);
    expect(first[0]?.key).toBe("offline:rep-1");
    expect(Object.is(first, second)).toBe(true);

    saveOnlineHistory({
      id: "onl-1",
      nicheId: "fashion-muslim",
      nicheLabel: "Fashion Muslim",
      businessIdea: "Hijab Voal",
      platform: "shopee",
      score: 72,
      createdAt: "2026-12-10T12:00:00.000Z",
    } as OnlineAnalysisResult);

    const third = getLocalPlansSnapshot();
    const fourth = getLocalPlansSnapshot();

    expect(third).toHaveLength(2);
    expect(third[0]?.key).toBe("online:onl-1");
    expect(third[1]?.key).toBe("offline:rep-1");
    expect(Object.is(third, first)).toBe(false);
    expect(Object.is(third, fourth)).toBe(true);

    setStorageAccountScope("user-a");
    expect(getLocalPlansSnapshot()).toHaveLength(0);
    setStorageAccountScope(null);
    expect(getLocalPlansSnapshot()).toHaveLength(2);
  });

  it("parses and formats plan query params", () => {
    expect(parsePlanParam("offline:abc-123")).toEqual({ model: "offline", id: "abc-123" });
    expect(parsePlanParam("online:onl-99")).toEqual({ model: "online", id: "onl-99" });
    expect(parsePlanParam("invalid")).toBeNull();
    expect(planHref({ model: "online", id: "onl-99" })).toBe("/dashboard?plan=online:onl-99");
  });
});
