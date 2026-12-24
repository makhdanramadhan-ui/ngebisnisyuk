"use client";

import { useEffect, useRef, useState } from "react";
import { formatNumber } from "@/lib/client/format";
import { tx, useLocale } from "@/lib/client/locale";
import {
  ChartCardButton,
  CumulativeBepAreaChart,
  DonutCompositionChart,
  HorizontalRankingChart,
  RadialScoreGaugeChart,
  SensitivityColumnsChart,
  SpatialRadiusScatterChart,
} from "@/components/dashboard/DashboardCharts";
import { OfflineChartGrid } from "@/components/dashboard/OfflineChartGrid";
import type { SpatialPoint } from "@/components/dashboard/chartMath";
import {
  DASHBOARD_CHART_COLORS,
  DASHBOARD_SERIES_COLORS,
} from "@/components/dashboard/dashboardPalette";

const DEMO_RANKING = [
  { id: "gym", labels: ["Gym", "Gym"], score: 68 },
  { id: "catering", labels: ["Katering", "Catering"], score: 61 },
  { id: "toys", labels: ["Mainan & Bayi", "Toys & Baby"], score: 60 },
  { id: "boarding", labels: ["Kos", "Boarding House"], score: 59 },
  { id: "gaming", labels: ["Warnet & PS", "Gaming Cafe"], score: 58 },
  { id: "garage", labels: ["Bengkel Mobil", "Auto Repair"], score: 55 },
] as const;

const DEMO_MARKET = [
  { labels: ["Kuliner", "Food"], value: 32, pct: 20 },
  { labels: ["Angkringan", "Street Food"], value: 24, pct: 15 },
  { labels: ["Kafe", "Cafe"], value: 12, pct: 7 },
  { labels: ["Lainnya", "Other"], value: 94, pct: 58 },
] as const;

const DEMO_DEMAND = [39, 52, 20];
const DEMO_DEMAND_POINTS = Array.from({ length: 39 }, (_, i): SpatialPoint => {
  const angle = i * Math.PI * (3 - Math.sqrt(5));
  const distanceKm = 0.92 * ((i + 1) / 39) ** 1.5;
  return {
    id: `demo-demand-${i}`,
    kind: "demand",
    name: null,
    nx: Math.cos(angle) * distanceKm,
    ny: Math.sin(angle) * distanceKm,
    distanceKm,
  };
});
const DEMO_MAP_POINTS: SpatialPoint[] = [
  { id: "demo-tutor", kind: "osm", name: null, nx: 0.16, ny: 0.13, distanceKm: 0.21 },
  ...DEMO_DEMAND_POINTS,
];

export function LaptopScreenDashboard({ embedded = false }: { embedded?: boolean }) {
  const { locale } = useLocale();
  const frameRef = useRef<HTMLDivElement>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState<number | null>(null);

  useEffect(() => {
    const frame = frameRef.current;
    const board = boardRef.current;
    if (!embedded || !frame || !board) return;

    const measure = () => {
      if (!frame.clientWidth || !frame.clientHeight || !board.offsetHeight) return;
      setScale(
        Math.min(
          1,
          (frame.clientWidth - 24) / board.offsetWidth,
          (frame.clientHeight - 24) / board.offsetHeight,
        ),
      );
    };

    const observer = new ResizeObserver(measure);
    observer.observe(frame);
    observer.observe(board);
    measure();
    return () => observer.disconnect();
  }, [embedded]);

  const lang = locale === "en" ? 1 : 0;
  const rankings = DEMO_RANKING.map(({ id, labels, score }, i) => ({
    id,
    label: labels[lang],
    value: score,
    maxValue: 100,
    color: DASHBOARD_CHART_COLORS[i % DASHBOARD_CHART_COLORS.length],
  }));
  const totalPoi = DEMO_MARKET.reduce((total, { value }) => total + value, 0);
  const category = tx(locale, "Bimbel / Kursus", "Tutoring / Courses");

  return (
    <div ref={frameRef} className={embedded ? "absolute inset-0" : "mx-auto max-w-[1380px]"}>
      <div
        ref={boardRef}
        className={
          embedded ? "absolute left-1/2 top-1/2 w-[min(calc(100%_-_32px),1380px)]" : undefined
        }
        style={
          embedded
            ? {
                transform: `translate(-50%, -50%) scale(${scale ?? 1})`,
                visibility: scale === null ? "hidden" : undefined,
              }
            : undefined
        }
      >
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-xl font-semibold text-strong">
              {tx(locale, "Analitik Mendalam & Komposisi", "Detailed Analytics & Composition")}
            </h2>
            <p className="mt-1 text-xs text-muted">
              {category} · Radius 1 km · {totalPoi} POI
            </p>
          </div>
          <span className="rounded-full border border-line/12 bg-surface px-3 py-1 text-xs font-medium text-body">
            {tx(locale, "Data contoh", "Sample data")}
          </span>
        </div>

        <OfflineChartGrid
          widePreview={embedded}
          score={
            <ChartCardButton
              title={tx(locale, "Skor Peluang Lokasi", "Location Opportunity Score")}
              subtitle={`${tx(locale, "Bimbel", "Tutoring")} · Radius 1 km`}
              badge={{ text: "Top #7", tone: "accent" }}
              highlighted
            >
              <RadialScoreGaugeChart
                score={55}
                statusLabel={tx(locale, "Sedang", "Moderate")}
                miniTitle={tx(locale, "Skor 3 Kategori Teratas", "Top 3 Category Scores")}
                miniBars={rankings.slice(0, 3)}
              />
            </ChartCardButton>
          }
          ranking={
            <ChartCardButton
              title={tx(locale, "Peringkat Skor Kategori", "Category Score Ranking")}
              subtitle={tx(locale, "Skor deterministik 0–100", "Deterministic score from 0 to 100")}
              badge={{ text: `32 ${tx(locale, "Kategori", "Categories")}`, tone: "accent" }}
            >
              <HorizontalRankingChart items={rankings} ticks={[0, 25, 50, 75, 100]} />
            </ChartCardButton>
          }
          cashflow={
            <ChartCardButton
              title={tx(locale, "Kurva Arus Kas & BEP 12 Bln", "12-Mo Cashflow & BEP Curve")}
              subtitle={tx(
                locale,
                "Proyeksi arus kas setelah simulasi dihitung",
                "Cashflow projection after simulation",
              )}
            >
              <CumulativeBepAreaChart series={null} readOnly />
            </ChartCardButton>
          }
          map={
            <ChartCardButton
              title={tx(locale, "Peta Kompetitor Radius 1 km", "Competitor Map 1 km Radius")}
              subtitle={`1 ${tx(locale, "Bimbel", "Tutoring business")} · ${formatNumber(0.3, 1, locale)}/km²`}
            >
              <SpatialRadiusScatterChart
                radiusKm={1}
                points={DEMO_MAP_POINTS}
                osmCount={1}
                manualCount={0}
                demandCount={DEMO_DEMAND_POINTS.length}
              />
            </ChartCardButton>
          }
          composition={
            <ChartCardButton
              title={tx(locale, "Distribusi Porsi Pasar POI", "POI Market Share Distribution")}
              subtitle={tx(
                locale,
                `${totalPoi} usaha aktif di radius 1 km`,
                `${totalPoi} active businesses within 1 km`,
              )}
            >
              <DonutCompositionChart
                segments={DEMO_MARKET.map(({ labels, pct, value }, i) => ({
                  label: labels[lang],
                  value,
                  pct,
                  color: DASHBOARD_CHART_COLORS[i],
                }))}
                centerValue={String(totalPoi)}
                centerLabel="Total POI"
              />
            </ChartCardButton>
          }
          comparison={
            <ChartCardButton
              title={tx(locale, "Permintaan vs Kompetitor", "Demand vs Competitors")}
              subtitle={tx(locale, "Perbandingan 3 kategori teratas", "Top 3 category comparison")}
            >
              <SensitivityColumnsChart
                groups={rankings.slice(0, 3).map(({ label, value }, i) => ({
                  label,
                  a: DEMO_DEMAND[i],
                  b: 2,
                  c: value,
                  callout: String(value),
                }))}
                seriesConfig={[
                  {
                    key: "a",
                    label: tx(locale, "Permintaan", "Demand"),
                    color: DASHBOARD_SERIES_COLORS.primary,
                  },
                  {
                    key: "b",
                    label: tx(locale, "Kompetitor", "Competitors"),
                    color: DASHBOARD_SERIES_COLORS.tertiary,
                  },
                  {
                    key: "c",
                    label: tx(locale, "Skor", "Score"),
                    color: DASHBOARD_SERIES_COLORS.secondary,
                  },
                ]}
              />
            </ChartCardButton>
          }
        />
      </div>
    </div>
  );
}
