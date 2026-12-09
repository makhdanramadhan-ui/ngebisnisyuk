import {
  ALLOWED_RADII_KM,
  BUSINESS_CATEGORIES,
  CATEGORY_DEFINITIONS,
  CATEGORY_LABELS,
  CATEGORY_SECTORS,
  type CategorySector,
} from "@/lib/scoring/constants";
import type { BusinessCategory, DemandSource } from "@/lib/scoring/types";

export { ALLOWED_RADII_KM, BUSINESS_CATEGORIES, CATEGORY_LABELS, CATEGORY_SECTORS };

export type CategoryMeta = {
  id: BusinessCategory;
  label: string;
  shortLabel: string;
  color: string;
  softBg: string;
  hint: string;
  sector: CategorySector;
  keywords: readonly string[];
};

export const CATEGORY_META = Object.fromEntries(
  CATEGORY_DEFINITIONS.map(
    ({
      id,
      label,
      shortLabel,
      color,
      softBg,
      hint,
      sector,
      keywords,
    }): [BusinessCategory, CategoryMeta] => [
      id,
      { id, label, shortLabel, color, softBg, hint, sector, keywords },
    ],
  ),
) as Record<BusinessCategory, CategoryMeta>;

export const DEMAND_META: Record<DemandSource, { label: string; color: string }> = {
  kampus: { label: "Kampus", color: "#5266EB" },
  sekolah: { label: "Sekolah", color: "#007F95" },
  kantor: { label: "Kantor", color: "#8971B8" },
  permukiman: { label: "Permukiman", color: "#188554" },
  faskes: { label: "Faskes", color: "#D03275" },
  transportasi: { label: "Transportasi", color: "#C45000" },
};

export type DemoPreset = {
  id: string;
  city: string;
  label: string;
  address: string;
  lat: number;
  lng: number;
  radiusKm: (typeof ALLOWED_RADII_KM)[number];
};

export const DEMO_PRESETS: readonly DemoPreset[] = [
  {
    id: "bogor",
    city: "Bogor",
    label: "Bogor — Sekitar Pajajaran & IPB",
    address: "Jl. Raya Pajajaran, Bogor Tengah, Kota Bogor, Jawa Barat",
    lat: -6.5971,
    lng: 106.806,
    radiusKm: 1,
  },
  {
    id: "jakarta",
    city: "Jakarta",
    label: "Jakarta — Tebet & Sekitarnya",
    address: "Tebet, Jakarta Selatan, DKI Jakarta",
    lat: -6.2297,
    lng: 106.8576,
    radiusKm: 1,
  },
  {
    id: "bandung",
    city: "Bandung",
    label: "Bandung — Dago & Sekitar ITB",
    address: "Jl. Ir. H. Juanda (Dago), Coblong, Kota Bandung, Jawa Barat",
    lat: -6.8915,
    lng: 107.6107,
    radiusKm: 1,
  },
] as const;

export const DEFAULT_CENTER = {
  lat: DEMO_PRESETS[0].lat,
  lng: DEMO_PRESETS[0].lng,
};
