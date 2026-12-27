import { CATEGORY_META } from "@/lib/client/constants";
import { formatCompactIdr } from "@/lib/client/format";
import type { Locale } from "@/lib/client/locale";
import type { BreakEvenInput } from "@/lib/finance/breakEven";
import { paybackMonths } from "@/lib/finance/rounding";
import type { OnlineAnalysisResult, OnlineCompetitor } from "@/lib/online/types";
import type { CategoryScoreResult, ScoringResult } from "@/lib/scoring/types";
import { DASHBOARD_CHART_COLORS } from "./dashboardPalette";

export type CashflowPoint = {
  month: number;
  label: string;
  target: number;
  pessimistic: number;
};

export type CumulativeCashflowSeries = {
  points: CashflowPoint[];
  bepMonth: number | null;
  minY: number;
  maxY: number;
};

export type SensitivityScenario = {
  label: string;
  omzet: number;
  totalBiaya: number;
  labaBersih: number;
  isTarget: boolean;
};

export type HistogramBucket = {
  index: number;
  rangeLabel: string;
  shortLabel: string;
  count: number;
  hasPlanned: boolean;
  hasMedian: boolean;
};

export type SpatialPoint = {
  id: string;
  name: string | null;
  kind: "osm" | "manual" | "demand";
  nx: number;
  ny: number;
  distanceKm: number;
};

export type DonutSegment = {
  label: string;
  value: number;
  pct: number;
  color: string;
};

function formatCompactPriceLabel(value: number, locale: Locale = "id"): string {
  if (value >= 1_000_000) {
    return formatCompactIdr(value, locale, { unit: "m", maxFractionDigits: 1 });
  }
  return formatCompactIdr(Math.round(value / 1_000) * 1_000, locale, {
    unit: "k",
    maxFractionDigits: 0,
  });
}

/** Build a 13-point (B0..B12) cumulative cashflow trajectory for target and conservative scenarios. */
export function buildCumulativeCashflowSeries(params: {
  modalAwal: number;
  labaBersihBulanan: number;
  pessimisticMonthlyNet?: number;
}): CumulativeCashflowSeries {
  const modal = Math.max(0, Math.round(params.modalAwal));
  const targetNet = Math.round(params.labaBersihBulanan);
  const pessimisticNet =
    params.pessimisticMonthlyNet !== undefined
      ? Math.round(params.pessimisticMonthlyNet)
      : targetNet > 0
        ? Math.round(targetNet * 0.45)
        : Math.round(targetNet * 1.15);

  const points: CashflowPoint[] = [];
  let minY = -modal;
  let maxY = 0;

  for (let month = 0; month <= 12; month++) {
    const target = -modal + targetNet * month;
    const pessimistic = -modal + pessimisticNet * month;
    minY = Math.min(minY, target, pessimistic);
    maxY = Math.max(maxY, target, pessimistic);
    points.push({
      month,
      label: `B${month}`,
      target,
      pessimistic,
    });
  }

  const bepMonth = paybackMonths(modal, targetNet);

  return {
    points,
    bepMonth,
    minY,
    maxY: Math.max(maxY, 1),
  };
}

/** Compute 3 deterministic monthly scenarios (0.6x, 1.0x, 1.4x user volume) for Offline BEP. */
export function buildOfflineSensitivityScenarios(
  input: BreakEvenInput,
  locale: Locale = "id",
): SensitivityScenario[] {
  const days = input.hariBukaPerBulan ?? 26;
  const multipliers = [
    { factor: 0.6, tag: "Pesimis", isTarget: false },
    { factor: 1.0, tag: "Target", isTarget: true },
    { factor: 1.4, tag: "Optimis", isTarget: false },
  ] as const;

  return multipliers.map(({ factor, isTarget }) => {
    const dailyUnits = Math.round(input.penjualanPerHari * factor);
    const unitPerBulan = dailyUnits * days;
    const omzet = Math.round(unitPerBulan * input.hargaJual);
    const totalBiaya = Math.round(unitPerBulan * input.hppPerUnit + input.biayaBulanan);
    const labaBersih = omzet - totalBiaya;
    return {
      label: `${dailyUnits}${locale === "en" ? "/day" : "/hr"}`,
      omzet,
      totalBiaya,
      labaBersih,
      isTarget,
    };
  });
}

/** Compute 3 deterministic monthly scenarios (0.6x, 1.0x, 1.4x user orders) for Online BEP. */
export function buildOnlineSensitivityScenarios(
  analysis: OnlineAnalysisResult,
  bepInput: { biayaTetapBulanan: number; penjualanPerHari: number; hariBukaPerBulan: number },
  locale: Locale = "id",
): SensitivityScenario[] {
  const days = bepInput.hariBukaPerBulan;
  const variableCostPerUnit =
    analysis.hppPerUnit +
    analysis.packingCostPerUnit +
    (analysis.plannedPrice * (analysis.marketplaceFeePct + analysis.adsPct)) / 100;

  return [
    { factor: 0.6, isTarget: false },
    { factor: 1.0, isTarget: true },
    { factor: 1.4, isTarget: false },
  ].map(({ factor, isTarget }) => {
    const dailyUnits = Math.round(bepInput.penjualanPerHari * factor);
    const unitPerBulan = dailyUnits * days;
    const omzet = Math.round(analysis.plannedPrice * unitPerBulan);
    const totalBiaya = Math.round(variableCostPerUnit * unitPerBulan + bepInput.biayaTetapBulanan);
    const labaBersih = omzet - totalBiaya;
    return {
      label: `${dailyUnits}${locale === "en" ? "/day" : "/hr"}`,
      omzet,
      totalBiaya,
      labaBersih,
      isTarget,
    };
  });
}

/** Group marketplace competitor prices into 5 contiguous buckets and flag planned & median buckets. */
export function buildPriceHistogramBuckets(
  competitors: OnlineCompetitor[],
  plannedPrice: number,
  medianPrice: number,
  locale: Locale = "id",
): HistogramBucket[] {
  const prices = competitors.map((item) => item.price).filter((p) => Number.isFinite(p) && p > 0);
  const allPrices = [...prices, plannedPrice, medianPrice].filter(
    (p) => Number.isFinite(p) && p > 0,
  );

  if (allPrices.length === 0) {
    return Array.from({ length: 5 }, (_, index) => ({
      index,
      rangeLabel: "-",
      shortLabel: "-",
      count: 0,
      hasPlanned: false,
      hasMedian: false,
    }));
  }

  const rawMin = Math.min(...allPrices);
  const rawMax = Math.max(...allPrices);
  const span = Math.max(5_000, rawMax - rawMin);
  const step = Math.ceil(span / 5 / 500) * 500 || 1_000;
  const start = Math.max(0, Math.floor(rawMin / 1_000) * 1_000);

  const buckets: HistogramBucket[] = Array.from({ length: 5 }, (_, index) => {
    const low = start + step * index;
    const high = low + step;
    const midpoint = Math.round((low + high) / 2);
    return {
      index,
      rangeLabel: `${formatCompactPriceLabel(low, locale)}-${formatCompactPriceLabel(high, locale)}`,
      shortLabel: formatCompactPriceLabel(midpoint, locale),
      count: 0,
      hasPlanned: false,
      hasMedian: false,
    };
  });

  const bucketIndexFor = (value: number): number => {
    const idx = Math.floor((value - start) / step);
    return Math.max(0, Math.min(4, idx));
  };

  for (const price of prices) {
    buckets[bucketIndexFor(price)].count += 1;
  }

  buckets[bucketIndexFor(plannedPrice)].hasPlanned = true;
  buckets[bucketIndexFor(medianPrice)].hasMedian = true;

  return buckets;
}

/** Project lat/lng competitors and demand points onto normalized [-0.92, 0.92] coordinates. */
export function buildSpatialScatterPoints(params: {
  center: { lat: number; lng: number };
  radiusKm: number;
  competitors: ScoringResult["competitors"];
  demandPoints: ScoringResult["demandPoints"];
}): SpatialPoint[] {
  const safeRadius = Math.max(0.1, params.radiusKm);
  const cosLat = Math.max(0.2, Math.cos((params.center.lat * Math.PI) / 180));

  const clampNormalized = (dxKm: number, dyKm: number) => {
    const x = dxKm / safeRadius;
    const y = -dyKm / safeRadius;
    const dist = Math.hypot(x, y);
    if (dist <= 0.92) {
      return { nx: Number(x.toFixed(3)), ny: Number(y.toFixed(3)) };
    }
    const scale = 0.92 / dist;
    return {
      nx: Number((x * scale).toFixed(3)),
      ny: Number((y * scale).toFixed(3)),
    };
  };

  const competitorDots: SpatialPoint[] = params.competitors.map((item) => {
    const dxKm = (item.lng - params.center.lng) * 111.32 * cosLat;
    const dyKm = (item.lat - params.center.lat) * 110.574;
    const { nx, ny } = clampNormalized(dxKm, dyKm);
    return {
      id: `comp-${item.id}`,
      name: item.name,
      kind: item.isManual ? "manual" : "osm",
      nx,
      ny,
      distanceKm: item.distanceKm,
    };
  });

  const demandDots: SpatialPoint[] = params.demandPoints.map((item) => {
    const dxKm = (item.lng - params.center.lng) * 111.32 * cosLat;
    const dyKm = (item.lat - params.center.lat) * 110.574;
    const { nx, ny } = clampNormalized(dxKm, dyKm);
    return {
      id: `dem-${item.id}`,
      name: item.name,
      kind: "demand",
      nx,
      ny,
      distanceKm: item.distanceKm,
    };
  });

  return [...competitorDots, ...demandDots];
}

const DONUT_PALETTE = DASHBOARD_CHART_COLORS;

/** Aggregate offline category counts into up to 4 donut slices summing cleanly to 100%. */
export function buildOfflineMarketDonut(
  categories: CategoryScoreResult[],
  totalBusinesses: number,
  locale: Locale = "id",
): DonutSegment[] {
  if (totalBusinesses <= 0) {
    return [
      {
        label: locale === "en" ? "No data" : "Belum ada data",
        value: 0,
        pct: 0,
        color: DASHBOARD_CHART_COLORS[0],
      },
    ];
  }

  const nonZero = [...categories]
    .filter((cat) => cat.competitorCount > 0)
    .sort((a, b) => b.competitorCount - a.competitorCount);

  if (nonZero.length === 0) {
    return [
      {
        label: locale === "en" ? "No data" : "Belum ada data",
        value: 0,
        pct: 0,
        color: DASHBOARD_CHART_COLORS[0],
      },
    ];
  }

  const topThree = nonZero.slice(0, 3);
  const restCount = nonZero.slice(3).reduce((acc, cat) => acc + cat.competitorCount, 0);
  const sumTop = topThree.reduce((acc, cat) => acc + cat.competitorCount, 0);
  const totalCount = Math.max(1, sumTop + restCount);

  const rawRows = [
    ...topThree.map((cat, idx) => ({
      label: CATEGORY_META[cat.category].shortLabel,
      value: cat.competitorCount,
      color: DONUT_PALETTE[idx],
    })),
    ...(restCount > 0
      ? [
          {
            label: locale === "en" ? "Others" : "Lainnya",
            value: restCount,
            color: DONUT_PALETTE[3],
          },
        ]
      : []),
  ];

  return rawRows.map((row) => ({
    ...row,
    pct: Math.round((row.value / totalCount) * 100),
  }));
}

/** Build 5 unit-economics slices (HPP, Net Margin, Admin Fee, Packing, Ads) out of Online selling price. */
export function buildOnlineUnitDonut(
  analysis: OnlineAnalysisResult,
  locale: "id" | "en" = "id",
): DonutSegment[] {
  const safePrice = Math.max(1, analysis.plannedPrice);
  const hpp = Math.max(0, analysis.hppPerUnit);
  const adminFee = Math.max(0, analysis.marketplaceFeePerUnit);
  const packing = Math.max(0, analysis.packingCostPerUnit);
  const ads = Math.max(0, analysis.adsCostPerUnit);
  const net = Math.max(0, analysis.netMarginPerUnit);

  return [
    {
      label: locale === "en" ? "COGS" : "HPP Bahan",
      value: Math.round(hpp),
      pct: Math.round((hpp / safePrice) * 100),
      color: DONUT_PALETTE[0],
    },
    {
      label: locale === "en" ? "Net Margin" : "Laba Bersih",
      value: Math.round(analysis.netMarginPerUnit),
      pct: Math.round((net / safePrice) * 100),
      color: DONUT_PALETTE[1],
    },
    {
      label: locale === "en" ? "Admin Fee" : "Potongan Admin",
      value: Math.round(adminFee),
      pct: Math.round((adminFee / safePrice) * 100),
      color: DONUT_PALETTE[2],
    },
    {
      label: "Packing",
      value: Math.round(packing),
      pct: Math.round((packing / safePrice) * 100),
      color: DONUT_PALETTE[3],
    },
    {
      label: locale === "en" ? "Ad Spend" : "Iklan Ads",
      value: Math.round(ads),
      pct: Math.round((ads / safePrice) * 100),
      color: DONUT_PALETTE[4],
    },
  ];
}
