import fs from "node:fs";
import path from "node:path";
import { DEMO_PRESETS } from "@/lib/client/constants";
import { fetchOverpassPois, type DemoSnapshotFile, type OverpassElement } from "@/lib/osm";
import { BUSINESS_OSM_TAGS, classifyOsmTags, DEMAND_OSM_TAGS } from "@/lib/scoring";

const SNAPSHOT_RADIUS_KM = 3;
const SNAPSHOTS_DIR = path.join(process.cwd(), "data", "snapshots");
const LOCATIONS = [
  ...DEMO_PRESETS.map(({ id, lat, lng }) => ({ id, lat, lng })),
  { id: "polindra-indramayu", lat: -6.4086, lng: 108.282 },
];
const RELEVANT_TAG_KEYS = new Set([
  "name",
  ...[...Object.values(BUSINESS_OSM_TAGS), ...Object.values(DEMAND_OSM_TAGS)]
    .flat()
    .map((rule) => rule.key),
]);

function slimElement(element: OverpassElement): OverpassElement {
  const tags = Object.fromEntries(
    Object.entries(element.tags ?? {}).filter(([key]) => RELEVANT_TAG_KEYS.has(key)),
  );
  return element.type === "node"
    ? { type: element.type, id: element.id, lat: element.lat, lon: element.lon, tags }
    : { type: element.type, id: element.id, center: element.center, tags };
}

for (const location of LOCATIONS) {
  const name = `${location.id}-${SNAPSHOT_RADIUS_KM}km`;
  const { elements, endpoint } = await fetchOverpassPois(
    location.lat,
    location.lng,
    SNAPSHOT_RADIUS_KM,
  );
  const relevant = elements
    .filter((element) => element.tags && classifyOsmTags(element.tags).length > 0)
    .map(slimElement);
  const snapshot: DemoSnapshotFile = {
    name,
    lat: location.lat,
    lng: location.lng,
    radiusKm: SNAPSHOT_RADIUS_KM,
    fetchedAt: new Date().toISOString(),
    elements: relevant,
  };
  fs.writeFileSync(path.join(SNAPSHOTS_DIR, `${name}.json`), `${JSON.stringify(snapshot)}\n`);
  console.log(`${name}: ${relevant.length} elements from ${endpoint}`);
}
