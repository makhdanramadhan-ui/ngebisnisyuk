import fs from "node:fs";
import path from "node:path";
import { fetchOverpassPois } from "@/lib/osm";
import { BUSINESS_CATEGORIES, scoreLocation, type BusinessCategory } from "@/lib/scoring";

const CALIBRATION_RADIUS_KM = 1;
const MIN_BUSINESSES = 15;
const CALIBRATION_PATH = path.join(process.cwd(), "data", "calibration.json");

const SAMPLE_LOCATIONS = [
  { name: "Jakarta Selatan - Tebet", lat: -6.2297, lng: 106.8576 },
  { name: "Jakarta Pusat - Kemayoran", lat: -6.1625, lng: 106.8456 },
  { name: "Depok - Margonda", lat: -6.3686, lng: 106.8324 },
  { name: "Bekasi - Kota", lat: -6.2383, lng: 106.9756 },
  { name: "Tangerang - Cikokol", lat: -6.2016, lng: 106.6327 },
  { name: "Bogor - Pajajaran", lat: -6.5971, lng: 106.806 },
  { name: "Bandung - Dago", lat: -6.8915, lng: 107.6107 },
  { name: "Bandung - Buahbatu", lat: -6.9468, lng: 107.6383 },
  { name: "Cirebon - Kota", lat: -6.7063, lng: 108.5571 },
  { name: "Indramayu - Kota", lat: -6.3265, lng: 108.3243 },
  { name: "Purwokerto - Kota", lat: -7.4246, lng: 109.2396 },
  { name: "Semarang - Tembalang", lat: -7.0563, lng: 110.4381 },
  { name: "Yogyakarta - Seturan", lat: -7.7666, lng: 110.4089 },
  { name: "Surakarta - Kentingan", lat: -7.5594, lng: 110.8566 },
  { name: "Malang - Dinoyo", lat: -7.9425, lng: 112.6127 },
  { name: "Surabaya - Keputih", lat: -7.2905, lng: 112.7962 },
  { name: "Denpasar - Renon", lat: -8.6731, lng: 115.2275 },
  { name: "Medan - Padang Bulan", lat: 3.5601, lng: 98.6567 },
  { name: "Palembang - Ilir Barat", lat: -2.9761, lng: 104.7419 },
  { name: "Makassar - Tamalanrea", lat: -5.1341, lng: 119.4889 },
];

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[middle - 1] + sorted[middle]) / 2 : sorted[middle];
}

const ratiosByCategory = new Map<BusinessCategory, number[]>(
  BUSINESS_CATEGORIES.map((category) => [category, []]),
);
const usedLocations: string[] = [];

for (const location of SAMPLE_LOCATIONS) {
  try {
    const { pois } = await fetchOverpassPois(location.lat, location.lng, CALIBRATION_RADIUS_KM);
    const result = scoreLocation({
      point: { lat: location.lat, lng: location.lng },
      radiusKm: CALIBRATION_RADIUS_KM,
      pois,
    });
    if (result.totalBusinesses < MIN_BUSINESSES) {
      console.log(`skip ${location.name}: ${result.totalBusinesses} businesses`);
      continue;
    }
    for (const category of result.categories) {
      ratiosByCategory.get(category.category)?.push(category.ratio);
    }
    usedLocations.push(location.name);
    console.log(`ok ${location.name}: ${result.totalBusinesses} businesses`);
  } catch (error) {
    console.log(`skip ${location.name}: ${error instanceof Error ? error.message : String(error)}`);
  }
}

const calibration = Object.fromEntries(
  [...ratiosByCategory].map(([category, ratios]) => {
    const positive = ratios.filter((ratio) => ratio > 0);
    const k = median(ratios) > 0 ? median(ratios) : median(positive);
    return [category, Number(k.toFixed(4))];
  }),
);

fs.writeFileSync(
  CALIBRATION_PATH,
  `${JSON.stringify(
    {
      ...calibration,
      _metadata: {
        method:
          "K = median rasio permintaan/(persaingan+1) per kategori; lokasi median mendapat skor 50",
        radiusKm: CALIBRATION_RADIUS_KM,
        minBusinesses: MIN_BUSINESSES,
        locations: usedLocations,
        generatedAt: new Date().toISOString(),
      },
    },
    null,
    2,
  )}\n`,
);
console.log(
  `calibrated ${BUSINESS_CATEGORIES.length} categories from ${usedLocations.length} locations`,
);
