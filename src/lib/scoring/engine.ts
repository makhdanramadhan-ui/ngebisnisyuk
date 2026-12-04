import {
  BUSINESS_CATEGORIES,
  CATEGORY_LABELS,
  DEMAND_LABELS,
  DEMAND_SOURCES,
  WEIGHT_MATRIX,
} from "./constants";
import { distanceFactor, haversineDistanceKm } from "./geo";
import { classifyOsmTags } from "./osm";
import type {
  BusinessCategory,
  CategoryScoreResult,
  ConfidenceLevel,
  ConfidenceResult,
  DemandFactorBreakdown,
  DemandSource,
  ScoreLabel,
  ScoringInput,
  ScoringResult,
} from "./types";

const RESIDENTIAL_UNIT_DIVISOR = 100;

export function getScoreLabel(score: number): ScoreLabel {
  if (score >= 60) {
    return "Berpeluang";
  }
  if (score >= 40) {
    return "Sedang";
  }
  return "Jenuh / berisiko";
}

export function computeConfidence(totalBusinesses: number, radiusKm: number): ConfidenceResult {
  const areaScale = radiusKm > 0 ? radiusKm * radiusKm : 1;
  const scaledCount = totalBusinesses / areaScale;

  let level: ConfidenceLevel;
  if (scaledCount < 15) {
    level = "Rendah";
  } else if (scaledCount <= 50) {
    level = "Sedang";
  } else {
    level = "Tinggi";
  }

  return {
    level,
    totalBusinesses,
    scaledCount,
  };
}

export function scoreLocation(input: ScoringInput): ScoringResult {
  const { point, radiusKm, pois, manualCompetitors = [], calibration } = input;

  const demandAccum: Record<DemandSource, { count: number; factorSum: number }> = {
    kampus: { count: 0, factorSum: 0 },
    sekolah: { count: 0, factorSum: 0 },
    kantor: { count: 0, factorSum: 0 },
    permukiman: { count: 0, factorSum: 0 },
    faskes: { count: 0, factorSum: 0 },
    transportasi: { count: 0, factorSum: 0 },
  };

  const supplyAccum: Record<
    BusinessCategory,
    { factorSum: number; count: number; manualCount: number }
  > = {
    kuliner: { factorSum: 0, count: 0, manualCount: 0 },
    kafe: { factorSum: 0, count: 0, manualCount: 0 },
    minimarket: { factorSum: 0, count: 0, manualCount: 0 },
    laundry: { factorSum: 0, count: 0, manualCount: 0 },
    fotokopi: { factorSum: 0, count: 0, manualCount: 0 },
    apotek: { factorSum: 0, count: 0, manualCount: 0 },
    barbershop: { factorSum: 0, count: 0, manualCount: 0 },
    bengkel: { factorSum: 0, count: 0, manualCount: 0 },
  };

  const competitors: ScoringResult["competitors"] = [];
  const demandPoints: ScoringResult["demandPoints"] = [];
  let totalBusinesses = 0;

  for (const poi of pois) {
    const dist = haversineDistanceKm(point, { lat: poi.lat, lng: poi.lng });
    if (dist > radiusKm) {
      continue;
    }
    const factor = distanceFactor(dist, radiusKm);
    if (factor <= 0) {
      continue;
    }

    const matches = classifyOsmTags(poi.tags);
    let countedAsBusiness = false;

    for (const match of matches) {
      if (match.kind === "business") {
        supplyAccum[match.category].factorSum += factor;
        supplyAccum[match.category].count += 1;
        competitors.push({
          id: poi.id,
          name: poi.name,
          category: match.category,
          lat: poi.lat,
          lng: poi.lng,
          distanceKm: dist,
          isManual: false,
        });
        if (!countedAsBusiness) {
          totalBusinesses += 1;
          countedAsBusiness = true;
        }
      } else {
        demandAccum[match.source].count += 1;
        demandAccum[match.source].factorSum += factor;
        if (match.source !== "permukiman") {
          demandPoints.push({
            id: poi.id,
            name: poi.name,
            source: match.source,
            lat: poi.lat,
            lng: poi.lng,
            distanceKm: dist,
          });
        }
      }
    }
  }

  for (const manual of manualCompetitors) {
    const dist = haversineDistanceKm(point, { lat: manual.lat, lng: manual.lng });
    if (dist > radiusKm) {
      continue;
    }
    const factor = distanceFactor(dist, radiusKm);
    if (factor <= 0) {
      continue;
    }

    supplyAccum[manual.category].factorSum += factor;
    supplyAccum[manual.category].count += 1;
    supplyAccum[manual.category].manualCount += 1;
    totalBusinesses += 1;

    competitors.push({
      id: manual.id,
      name: manual.name,
      category: manual.category,
      lat: manual.lat,
      lng: manual.lng,
      distanceKm: dist,
      isManual: true,
    });
  }

  const areaKm2 = Math.PI * radiusKm * radiusKm;

  const categories: CategoryScoreResult[] = BUSINESS_CATEGORIES.map((category) => {
    const factors: DemandFactorBreakdown[] = DEMAND_SOURCES.map((source) => {
      const weight = WEIGHT_MATRIX[category][source];
      const rawFactorSum = demandAccum[source].factorSum;
      const effectiveFactor =
        source === "permukiman" ? rawFactorSum / RESIDENTIAL_UNIT_DIVISOR : rawFactorSum;
      const contribution = weight * effectiveFactor;

      return {
        source,
        label: DEMAND_LABELS[source],
        count: demandAccum[source].count,
        weight,
        contribution,
      };
    });

    const demand = factors.reduce((sum, f) => sum + f.contribution, 0);
    const supply = supplyAccum[category].factorSum;
    const ratio = demand / (supply + 1);

    const rawK = calibration?.[category];
    const calibrationK =
      typeof rawK === "number" && Number.isFinite(rawK) && rawK > 0 ? rawK : null;

    const score =
      calibrationK !== null ? Math.round((100 * ratio) / (ratio + calibrationK)) : null;
    const label = score !== null ? getScoreLabel(score) : null;

    const competitorCount = supplyAccum[category].count;
    const manualCompetitorCount = supplyAccum[category].manualCount;
    const densityPerKm2 = areaKm2 > 0 ? competitorCount / areaKm2 : 0;
    const sharePct = totalBusinesses > 0 ? (competitorCount / totalBusinesses) * 100 : 0;

    return {
      category,
      name: CATEGORY_LABELS[category],
      demand,
      supply,
      ratio,
      calibrationK,
      score,
      label,
      competitorCount,
      manualCompetitorCount,
      densityPerKm2,
      sharePct,
      factors,
    };
  });

  categories.sort((a, b) => {
    if (a.score !== null && b.score !== null) {
      return b.score - a.score;
    }
    if (a.score !== null) return -1;
    if (b.score !== null) return 1;
    return b.ratio - a.ratio;
  });

  return {
    point,
    radiusKm,
    confidence: computeConfidence(totalBusinesses, radiusKm),
    totalBusinesses,
    categories,
    competitors,
    demandPoints,
  };
}
