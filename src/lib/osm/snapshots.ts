import fs from "node:fs";
import path from "node:path";
import { haversineDistanceKm, type RawPoi } from "@/lib/scoring";
import { parseOverpassElements, type OverpassElement } from "./overpass";

const SNAPSHOTS_DIR = path.join(process.cwd(), "data", "snapshots");
const MAX_SNAPSHOT_DISTANCE_KM = 5;

export type DemoSnapshotFile = {
  name: string;
  lat: number;
  lng: number;
  radiusKm: number;
  fetchedAt: string;
  elements: OverpassElement[];
};

export function loadDemoSnapshot(
  lat: number,
  lng: number,
  radiusKm: number,
): { pois: RawPoi[]; snapshotName: string } | null {
  try {
    if (!fs.existsSync(SNAPSHOTS_DIR)) {
      return null;
    }

    const files = fs.readdirSync(SNAPSHOTS_DIR).filter((file) => file.endsWith(".json"));
    let bestMatch: { file: DemoSnapshotFile; distanceKm: number; radiusDiff: number } | null =
      null;

    for (const fileName of files) {
      const fullPath = path.join(SNAPSHOTS_DIR, fileName);
      const raw = fs.readFileSync(fullPath, "utf8");
      const parsed = JSON.parse(raw) as DemoSnapshotFile;

      if (
        typeof parsed.lat !== "number" ||
        typeof parsed.lng !== "number" ||
        !Array.isArray(parsed.elements)
      ) {
        continue;
      }

      const distanceKm = haversineDistanceKm({ lat, lng }, { lat: parsed.lat, lng: parsed.lng });
      if (distanceKm > MAX_SNAPSHOT_DISTANCE_KM) {
        continue;
      }

      const radiusDiff = Math.abs((parsed.radiusKm ?? 1) - radiusKm);
      if (
        !bestMatch ||
        radiusDiff < bestMatch.radiusDiff ||
        (radiusDiff === bestMatch.radiusDiff && distanceKm < bestMatch.distanceKm)
      ) {
        bestMatch = { file: parsed, distanceKm, radiusDiff };
      }
    }

    if (!bestMatch) {
      return null;
    }

    return {
      pois: parseOverpassElements(bestMatch.file.elements),
      snapshotName: bestMatch.file.name,
    };
  } catch {
    return null;
  }
}
