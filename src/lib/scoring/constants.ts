import { CATEGORY_DEFINITIONS, type BusinessCategory, type OsmTagRule } from "./categories";
import type { DemandSource } from "./types";

export {
  CATEGORY_DEFINITIONS,
  CATEGORY_SECTORS,
  type CategoryDefinition,
  type CategorySector,
  type OsmTagRule,
} from "./categories";

export const ALLOWED_RADII_KM = [0.5, 1, 2] as const;

export const BUSINESS_CATEGORIES: readonly BusinessCategory[] = CATEGORY_DEFINITIONS.map(
  (definition) => definition.id,
);

function mapCategories<T>(select: (definition: (typeof CATEGORY_DEFINITIONS)[number]) => T) {
  return Object.fromEntries(
    CATEGORY_DEFINITIONS.map((definition) => [definition.id, select(definition)]),
  ) as Record<BusinessCategory, T>;
}

export const CATEGORY_LABELS = mapCategories<string>((definition) => definition.label);

export const DEMAND_SOURCES: readonly DemandSource[] = [
  "kampus",
  "sekolah",
  "kantor",
  "permukiman",
  "faskes",
  "transportasi",
] as const;

export const DEMAND_LABELS: Record<DemandSource, string> = {
  kampus: "Kampus",
  sekolah: "Sekolah",
  kantor: "Kantor",
  permukiman: "Permukiman (/100 bangunan)",
  faskes: "Faskes",
  transportasi: "Transportasi",
};

export const WEIGHT_MATRIX = mapCategories<Record<DemandSource, number>>(
  (definition) => definition.weights,
);

export const BUSINESS_OSM_TAGS = mapCategories<readonly OsmTagRule[]>(
  (definition) => definition.osmTags,
);

export const DEMAND_OSM_TAGS: Record<DemandSource, readonly OsmTagRule[]> = {
  kampus: [{ key: "amenity", values: ["university", "college"] }],
  sekolah: [{ key: "amenity", values: ["school"] }],
  kantor: [
    { key: "office", values: "*" },
    { key: "amenity", values: ["townhall"] },
  ],
  permukiman: [{ key: "building", values: ["house", "residential", "apartment", "dormitory"] }],
  faskes: [{ key: "amenity", values: ["hospital", "clinic"] }],
  transportasi: [
    { key: "railway", values: ["station"] },
    { key: "public_transport", values: ["station"] },
    { key: "amenity", values: ["bus_station"] },
  ],
};
