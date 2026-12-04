import type { BusinessCategory, DemandSource } from "./types";

export const ALLOWED_RADII_KM = [0.5, 1, 2] as const;

export const BUSINESS_CATEGORIES: readonly BusinessCategory[] = [
  "kuliner",
  "kafe",
  "minimarket",
  "laundry",
  "fotokopi",
  "apotek",
  "barbershop",
  "bengkel",
] as const;

export const CATEGORY_LABELS: Record<BusinessCategory, string> = {
  kuliner: "Kuliner",
  kafe: "Kafe / Kopi",
  minimarket: "Minimarket / Kelontong",
  laundry: "Laundry",
  fotokopi: "Fotokopi / ATK",
  apotek: "Apotek",
  barbershop: "Barbershop / Salon",
  bengkel: "Bengkel Motor",
};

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

export const WEIGHT_MATRIX: Record<BusinessCategory, Record<DemandSource, number>> = {
  kuliner: {
    kampus: 3,
    sekolah: 2,
    kantor: 3,
    permukiman: 2,
    faskes: 1,
    transportasi: 2,
  },
  kafe: {
    kampus: 3,
    sekolah: 1,
    kantor: 3,
    permukiman: 1,
    faskes: 0,
    transportasi: 2,
  },
  minimarket: {
    kampus: 1,
    sekolah: 1,
    kantor: 1,
    permukiman: 3,
    faskes: 1,
    transportasi: 1,
  },
  laundry: {
    kampus: 3,
    sekolah: 0,
    kantor: 1,
    permukiman: 2,
    faskes: 0,
    transportasi: 0,
  },
  fotokopi: {
    kampus: 3,
    sekolah: 3,
    kantor: 2,
    permukiman: 0,
    faskes: 0,
    transportasi: 0,
  },
  apotek: {
    kampus: 0,
    sekolah: 0,
    kantor: 1,
    permukiman: 2,
    faskes: 3,
    transportasi: 1,
  },
  barbershop: {
    kampus: 2,
    sekolah: 1,
    kantor: 1,
    permukiman: 2,
    faskes: 0,
    transportasi: 1,
  },
  bengkel: {
    kampus: 2,
    sekolah: 1,
    kantor: 1,
    permukiman: 2,
    faskes: 0,
    transportasi: 2,
  },
};

export type OsmTagRule = {
  key: string;
  values: readonly string[] | "*";
};

export const BUSINESS_OSM_TAGS: Record<BusinessCategory, readonly OsmTagRule[]> = {
  kuliner: [{ key: "amenity", values: ["restaurant", "fast_food", "food_court"] }],
  kafe: [{ key: "amenity", values: ["cafe"] }],
  minimarket: [{ key: "shop", values: ["convenience", "supermarket"] }],
  laundry: [{ key: "shop", values: ["laundry", "dry_cleaning"] }],
  fotokopi: [{ key: "shop", values: ["copyshop", "stationery"] }],
  apotek: [
    { key: "amenity", values: ["pharmacy"] },
    { key: "shop", values: ["chemist"] },
  ],
  barbershop: [{ key: "shop", values: ["hairdresser", "beauty"] }],
  bengkel: [{ key: "shop", values: ["motorcycle_repair", "motorcycle"] }],
};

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
