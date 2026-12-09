import { describe, expect, it } from "vitest";
import { buildOverpassQuery } from "@/lib/osm";
import { classifyOsmTags } from "@/lib/scoring";
import { searchCategories } from "./categorySearch";
import { resolveCanonicalCategory } from "./format";

describe("searchCategories", () => {
  it("ranks label matches above keyword matches", () => {
    const results = searchCategories("kopi");
    expect(results[0]).toBe("kafe");
    expect(results).toContain("angkringan");
    expect(results).not.toContain("fotokopi");
  });

  it("matches partially typed words", () => {
    expect(searchCategories("laun")).toEqual(["laundry"]);
  });

  it("matches multi-word queries regardless of case and accents", () => {
    expect(searchCategories("Cuci Motor")[0]).toBe("cuci_kendaraan");
    expect(searchCategories("kafé")[0]).toBe("kafe");
  });

  it("returns nothing for unrelated queries", () => {
    expect(searchCategories("kapal selam")).toEqual([]);
  });
});

describe("resolveCanonicalCategory", () => {
  it("resolves ids, labels and free-text business plans", () => {
    expect(resolveCanonicalCategory("toko_roti")).toBe("toko_roti");
    expect(resolveCanonicalCategory("Kafe / Kopi")).toBe("kafe");
    expect(resolveCanonicalCategory("laundry kiloan")).toBe("laundry");
    expect(resolveCanonicalCategory("bisnis antariksa")).toBeNull();
  });
});

describe("new category OSM coverage", () => {
  it("queries and classifies tags of newly added categories", () => {
    const query = buildOverpassQuery(-6.5978, 106.8053, 1);
    expect(query).toMatch(/\["shop"~"\^\([^"]*greengrocer[^"]*\)\$"\]/);
    expect(query).toMatch(/\["leisure"~"\^\([^"]*fitness_centre[^"]*\)\$"\]/);
    expect(query).toContain('nwr["office"](around:1000,-6.5978,106.8053);');

    expect(classifyOsmTags({ shop: "greengrocer" })).toEqual([
      { kind: "business", category: "toko_buah_sayur" },
    ]);
    expect(classifyOsmTags({ leisure: "fitness_centre" })).toEqual([
      { kind: "business", category: "gym" },
    ]);
  });
});
