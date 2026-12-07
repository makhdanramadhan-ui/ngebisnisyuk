import { ALLOWED_RADII_KM, BUSINESS_CATEGORIES, CATEGORY_LABELS } from "@/lib/scoring/constants";
import type { BusinessCategory, DemandSource } from "@/lib/scoring/types";

export { ALLOWED_RADII_KM, BUSINESS_CATEGORIES, CATEGORY_LABELS };

export type CategoryMeta = {
  id: BusinessCategory;
  label: string;
  shortLabel: string;
  color: string;
  softBg: string;
  hint: string;
};

export const CATEGORY_META: Record<BusinessCategory, CategoryMeta> = {
  kuliner: {
    id: "kuliner",
    label: "Kuliner",
    shortLabel: "Kuliner",
    color: "#D03275",
    softBg: "#FDF2F7",
    hint: "Warung makan, restoran, fast food",
  },
  kafe: {
    id: "kafe",
    label: "Kafe / Kopi",
    shortLabel: "Kafe",
    color: "#A38131",
    softBg: "#FBF8F0",
    hint: "Kedai kopi, coffee shop, minuman",
  },
  minimarket: {
    id: "minimarket",
    label: "Minimarket / Kelontong",
    shortLabel: "Minimarket",
    color: "#5266EB",
    softBg: "#EEF0FD",
    hint: "Toko sembako, kelontong, convenience",
  },
  laundry: {
    id: "laundry",
    label: "Laundry",
    shortLabel: "Laundry",
    color: "#007F95",
    softBg: "#EDF8FA",
    hint: "Laundry kiloan, cuci setrika, dry clean",
  },
  fotokopi: {
    id: "fotokopi",
    label: "Fotokopi / ATK",
    shortLabel: "Fotokopi",
    color: "#8971B8",
    softBg: "#F5F2FA",
    hint: "Percetakan, fotokopi, alat tulis",
  },
  apotek: {
    id: "apotek",
    label: "Apotek",
    shortLabel: "Apotek",
    color: "#188554",
    softBg: "#ECFDF3",
    hint: "Apotek, toko obat berizin",
  },
  barbershop: {
    id: "barbershop",
    label: "Barbershop / Salon",
    shortLabel: "Barbershop",
    color: "#C45000",
    softBg: "#FFF6ED",
    hint: "Pangkas rambut, barbershop, salon",
  },
  bengkel: {
    id: "bengkel",
    label: "Bengkel Motor",
    shortLabel: "Bengkel",
    color: "#535461",
    softBg: "#F4F5F9",
    hint: "Servis motor, suku cadang, tambal ban",
  },
};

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
