import {
  BUSINESS_CATEGORIES,
  BUSINESS_OSM_TAGS,
  DEMAND_OSM_TAGS,
  DEMAND_SOURCES,
  type OsmTagRule,
} from "./constants";
import type { PoiKind } from "./types";

function matchesRules(tags: Record<string, string>, rules: readonly OsmTagRule[]): boolean {
  for (const rule of rules) {
    const val = tags[rule.key];
    if (!val) {
      continue;
    }
    if (rule.values === "*" || rule.values.includes(val)) {
      return true;
    }
  }
  return false;
}

export function classifyOsmTags(tags: Record<string, string>): PoiKind[] {
  const matches: PoiKind[] = [];

  for (const category of BUSINESS_CATEGORIES) {
    if (matchesRules(tags, BUSINESS_OSM_TAGS[category])) {
      matches.push({ kind: "business", category });
    }
  }

  for (const source of DEMAND_SOURCES) {
    if (matchesRules(tags, DEMAND_OSM_TAGS[source])) {
      matches.push({ kind: "demand", source });
    }
  }

  return matches;
}
