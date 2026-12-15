"use client";

import { Maximize2, Sparkles } from "lucide-react";
import type { ReactNode } from "react";
import type { AiAdvice } from "@/lib/ai/advisor";
import { cn, formatCompactIdr, formatNumber } from "@/lib/client/format";
import { tx, useLocale } from "@/lib/client/locale";
import type {
  CumulativeCashflowSeries,
  DonutSegment,
  HistogramBucket,
  SpatialPoint,
} from "./chartMath";

type BadgeTone = "accent" | "success" | "warning" | "danger" | "neutral";

const BADGE_CLASSES: Record<BadgeTone, string> = {
  accent: "border-accent-soft/35 bg-accent/20 text-accent-soft",
  success: "border-success/35 bg-success-strong/20 text-success",
  warning: "border-warning/35 bg-warning-strong/20 text-warning",
  danger: "border-danger/35 bg-danger-strong/20 text-danger",
  neutral: "border-line/15 bg-raised text-body",
};

export type ChartCardButtonProps = {
  title: string;
  subtitle: string;
  badge?: { text: string; tone?: BadgeTone };
  highlighted?: boolean;
  onOpen: () => void;
  className?: string;
  children: ReactNode;
};

/** Interactive clickable chart card that opens a full detailed preview modal on click. */
export function ChartCardButton({
  title,
  subtitle,
  badge,
  highlighted = false,
  onOpen,
  className,
  children,
}: ChartCardButtonProps) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className={cn(
        "group mercury-card mercury-card-hover relative flex h-full w-full min-w-0 flex-col justify-between overflow-hidden rounded-3xl p-4 text-left transition-colors sm:p-5",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-soft",
        highlighted && "dashboard-peak-card",
        className,
      )}
    >
      <div className="flex w-full min-w-0 items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <h3 className="line-clamp-2 text-[14.5px] font-semibold leading-snug text-strong">
            {title}
          </h3>
          <p className="mt-0.5 line-clamp-1 text-[11px] font-medium text-muted">{subtitle}</p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {badge && (
            <span
              className={cn(
                "whitespace-nowrap rounded-full border px-2 py-0.5 text-[10.5px] font-semibold tabular-nums",
                BADGE_CLASSES[badge.tone ?? "neutral"],
              )}
            >
              {badge.text}
            </span>
          )}
          <span
            aria-hidden="true"
            className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-line/10 bg-raised text-muted transition-colors group-hover:border-accent-soft/40 group-hover:text-accent-soft"
          >
            <Maximize2 className="h-3 w-3" />
          </span>
        </div>
      </div>

      <div className="mt-3 flex w-full min-w-0 flex-1 flex-col justify-between">{children}</div>
    </button>
  );
}

type RadialScoreGaugeProps = {
  score: number | null;
  statusLabel: string;
  miniTitle: string;
  miniBars: Array<{ label: string; value: number | null | undefined; highlight?: boolean }>;
};

function describeGaugeArc(
  cx: number,
  cy: number,
  r: number,
  startDeg: number,
  endDeg: number,
): { path: string; endX: number; endY: number } {
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const x0 = cx + r * Math.cos(rad(startDeg));
  const y0 = cy + r * Math.sin(rad(startDeg));
  const x1 = cx + r * Math.cos(rad(endDeg));
  const y1 = cy + r * Math.sin(rad(endDeg));
  const sweep = endDeg - startDeg;
  const largeArc = sweep > 180 ? 1 : 0;
  return {
    path: `M ${x0.toFixed(1)} ${y0.toFixed(1)} A ${r} ${r} 0 ${largeArc} 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`,
    endX: x1,
    endY: y1,
  };
}

/** 240-degree radial gauge paired with a compact 3-column mini comparison chart. */
export function RadialScoreGaugeChart({
  score,
  statusLabel,
  miniTitle,
  miniBars,
}: RadialScoreGaugeProps) {
  const { locale } = useLocale();
  const safeScore = score !== null && Number.isFinite(score) ? score : null;
  const clamped = safeScore !== null ? Math.max(0, Math.min(100, safeScore)) : 0;
  const startDeg = 150;
  const totalSweep = 240;
  const trackArc = describeGaugeArc(110, 66, 48, startDeg, startDeg + totalSweep);
  const activeSweep = Math.max(4, (clamped / 100) * totalSweep);
  const activeArc = describeGaugeArc(110, 66, 48, startDeg, startDeg + activeSweep);
  const maxMini = Math.max(
    1,
    ...miniBars.map((item) =>
      typeof item.value === "number" && Number.isFinite(item.value) ? item.value : 0,
    ),
  );
  const peakMini = Math.max(
    0,
    ...miniBars.map((item) =>
      typeof item.value === "number" && Number.isFinite(item.value) ? item.value : 0,
    ),
  );

  const statusTone: BadgeTone =
    safeScore === null
      ? "neutral"
      : safeScore >= 60
        ? "success"
        : safeScore >= 40
          ? "warning"
          : "danger";
  const indicatorFill =
    safeScore === null
      ? "var(--muted)"
      : safeScore >= 60
        ? "var(--success)"
        : safeScore >= 40
          ? "var(--warning)"
          : "var(--danger)";

  return (
    <div className="flex min-w-0 flex-1 flex-col justify-between gap-2.5">
      <div className="flex flex-col items-center rounded-2xl border border-line/10 bg-canvas/75 px-3 pb-3 pt-2">
        <svg
          viewBox="0 0 220 104"
          className="mx-auto h-[96px] w-full max-w-[200px]"
          role="img"
          aria-label={
            safeScore !== null
              ? tx(locale, `Skor ${safeScore} dari 100`, `Score ${safeScore} out of 100`)
              : tx(locale, "Belum ada sampel", "No market samples")
          }
        >
          <path
            d={trackArc.path}
            fill="none"
            stroke="var(--raised)"
            strokeWidth="11"
            strokeLinecap="round"
          />
          {safeScore !== null && (
            <>
              <path
                d={activeArc.path}
                fill="none"
                stroke="var(--accent)"
                strokeWidth="11"
                strokeLinecap="round"
                style={{ filter: "drop-shadow(0 0 6px var(--accent))" }}
              />
              <circle
                cx={activeArc.endX}
                cy={activeArc.endY}
                r="4.5"
                fill={indicatorFill}
                stroke="var(--strong)"
                strokeWidth="1.5"
              />
            </>
          )}
          <text
            x="110"
            y="66"
            textAnchor="middle"
            className="fill-strong text-[27px] font-bold tabular-nums"
          >
            {safeScore !== null ? safeScore : "—"}
          </text>
          <text
            x="110"
            y="84"
            textAnchor="middle"
            className="fill-muted text-[10.5px] font-medium tabular-nums"
          >
            {safeScore !== null ? tx(locale, "dari 100", "out of 100") : "N/A"}
          </text>
        </svg>

        <span
          className={cn(
            "mt-1 inline-flex max-w-full items-center truncate rounded-full border px-2.5 py-0.5 text-[10.5px] font-semibold",
            BADGE_CLASSES[statusTone],
          )}
        >
          {statusLabel}
        </span>
      </div>

      <div className="min-w-0 rounded-2xl border border-line/10 bg-canvas/75 p-3">
        <p className="truncate text-[11px] font-semibold text-muted">{miniTitle}</p>
        <div className="mt-2 grid grid-cols-3 items-end gap-2">
          {miniBars.map((bar) => {
            const hasVal = typeof bar.value === "number" && Number.isFinite(bar.value);
            const safeVal = hasVal ? (bar.value as number) : 0;
            const pct = hasVal ? Math.max(18, Math.round((safeVal / maxMini) * 100)) : 18;
            const isPeak = hasVal && safeVal > 0 && safeVal === peakMini;
            const emphasized = bar.highlight || isPeak;
            return (
              <div key={bar.label} className="flex min-w-0 flex-col items-center gap-1">
                <span
                  className={cn(
                    "text-[11px] font-bold tabular-nums",
                    emphasized ? "text-accent-soft" : "text-muted",
                  )}
                >
                  {hasVal ? formatNumber(safeVal, 0, locale) : "—"}
                </span>
                <div className="flex h-8 w-full max-w-[40px] items-end justify-center">
                  <div
                    className={cn(
                      "w-full rounded-t-md rounded-b-[2px] transition-all",
                      emphasized ? "bg-accent" : "bg-raised-hover",
                      isPeak && "dashboard-peak-bar",
                    )}
                    style={{ height: `${Math.round((pct / 100) * 30)}px` }}
                  />
                </div>
                <span
                  title={bar.label}
                  className={cn(
                    "w-full truncate text-center text-[10.5px]",
                    emphasized ? "font-bold text-strong" : "font-medium text-muted",
                  )}
                >
                  {bar.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

type HorizontalBarItem = {
  id: string;
  label: string;
  value: number;
  maxValue?: number;
  color: string;
  highlight?: boolean;
};

/** Horizontal ranked bar chart inside recessed canvas plot. */
export function HorizontalRankingChart({
  items,
  ticks = [0, 25, 50, 75, 100],
  formatValue = (v) => String(Math.round(v)),
}: {
  items: HorizontalBarItem[];
  ticks?: number[];
  formatValue?: (value: number) => string;
}) {
  const maxVal = Math.max(1, ...items.map((item) => item.maxValue ?? 100));
  const peakValue = Math.max(0, ...items.map((item) => item.value));

  return (
    <div className="flex min-w-0 flex-1 flex-col justify-between rounded-2xl border border-line/10 bg-canvas/75 p-3">
      <div className="relative space-y-2.5">
        {items.map((item) => {
          const widthPct = Math.max(4, Math.min(100, (item.value / maxVal) * 100));
          const isPeak = item.value > 0 && item.value === peakValue;
          const emphasized = item.highlight || isPeak;
          return (
            <div
              key={item.id}
              className="grid grid-cols-[minmax(0,84px)_minmax(0,1fr)_38px] items-center gap-2"
            >
              <span
                title={item.label}
                className={cn(
                  "truncate text-[11.5px]",
                  emphasized ? "font-bold text-strong" : "font-medium text-body",
                )}
              >
                {item.label}
              </span>
              <div className="relative h-4 rounded-full bg-raised">
                <div
                  className={cn(
                    "h-full rounded-full transition-all",
                    isPeak && "dashboard-peak-bar",
                  )}
                  style={{
                    width: `${widthPct}%`,
                    backgroundColor: isPeak ? "var(--accent)" : item.color,
                  }}
                />
              </div>
              <span
                className={cn(
                  "text-right text-[11.5px] tabular-nums",
                  emphasized ? "font-bold text-accent-soft" : "font-semibold text-muted",
                )}
              >
                {formatValue(item.value)}
              </span>
            </div>
          );
        })}
      </div>

      <div className="mt-3 grid grid-cols-[minmax(0,84px)_minmax(0,1fr)_38px] items-center gap-2 border-t border-line/8 pt-2">
        <span />
        <div className="flex items-center justify-between text-[11px] font-medium tabular-nums text-muted">
          {ticks.map((tick) => (
            <span key={tick}>{formatValue(tick)}</span>
          ))}
        </div>
        <span />
      </div>
    </div>
  );
}

/** 12-month cumulative cashflow & BEP intersection SVG area/line plot. */
export function CumulativeBepAreaChart({
  series,
  targetLegend,
  pessimisticLegend,
}: {
  series: CumulativeCashflowSeries | null;
  targetLegend?: string;
  pessimisticLegend?: string;
}) {
  const { locale } = useLocale();
  if (!series) {
    return (
      <div className="flex flex-1 flex-col justify-between rounded-2xl border border-line/10 bg-canvas/75 p-3">
        <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-line/12 px-4 py-6 text-center">
          <div className="mb-2 h-[1px] w-full max-w-[220px] border-t border-dashed border-accent-soft/45" />
          <p className="text-xs font-medium text-strong">
            {tx(locale, "Simulasi BEP belum dihitung", "BEP simulation not calculated")}
          </p>
          <p className="mt-1 max-w-[240px] text-[11px] leading-relaxed text-muted">
            {tx(
              locale,
              "Klik kartu ini untuk mengisi modal dan target penjualan harian agar kurva 12 bulan tampil akurat.",
              "Click this card to enter capital and daily sales target for an accurate 12-month curve.",
            )}
          </p>
        </div>
        <div className="mt-2 flex items-center justify-between text-[11px] text-muted">
          <span>B0</span>
          <span>B3</span>
          <span>B6</span>
          <span>B9</span>
          <span>B12</span>
        </div>
      </div>
    );
  }

  const x0 = 44;
  const xEnd = 304;
  const yTop = 18;
  const yBottom = 148;
  const range = Math.max(1, series.maxY - series.minY);
  const toX = (month: number) => x0 + (month / 12) * (xEnd - x0);
  const toY = (val: number) => yBottom - ((val - series.minY) / range) * (yBottom - yTop);

  const zeroY = Math.max(yTop, Math.min(yBottom, toY(0)));
  const modalVal = series.points[0]?.target ?? 0;

  const targetCoords = series.points.map(
    (pt) => `${toX(pt.month).toFixed(1)},${toY(pt.target).toFixed(1)}`,
  );
  const pessCoords = series.points.map(
    (pt) => `${toX(pt.month).toFixed(1)},${toY(pt.pessimistic).toFixed(1)}`,
  );

  const bepClamped = series.bepMonth !== null ? Math.max(0, Math.min(12, series.bepMonth)) : null;
  const bepX = bepClamped !== null ? toX(bepClamped) : null;

  const startY = toY(series.points[0]!.target);
  const endY = toY(series.points[12]!.target);
  const formatCompactJuta = (val: number) =>
    formatCompactIdr(val, locale, {
      unit: "m",
      maxFractionDigits: Math.abs(val / 1_000_000) < 10 ? 1 : 0,
      signed: true,
    });

  const deficitPolygon =
    bepX !== null
      ? `${x0},${zeroY.toFixed(1)} ${x0},${startY.toFixed(1)} ${bepX.toFixed(1)},${zeroY.toFixed(1)}`
      : `${x0},${zeroY.toFixed(1)} ${x0},${startY.toFixed(1)} ${xEnd},${endY.toFixed(1)} ${xEnd},${zeroY.toFixed(1)}`;

  const profitPolygon =
    bepX !== null && series.points[12]!.target > 0
      ? `${bepX.toFixed(1)},${zeroY.toFixed(1)} ${xEnd},${endY.toFixed(1)} ${xEnd},${zeroY.toFixed(1)}`
      : null;

  return (
    <div className="flex flex-1 flex-col justify-between rounded-2xl border border-line/10 bg-canvas/75 p-3">
      <svg
        viewBox="0 0 320 176"
        className="h-[176px] w-full"
        role="img"
        aria-label={tx(
          locale,
          "Kurva arus kas dan titik impas BEP 12 bulan",
          "12-month cumulative cashflow and BEP break-even curve",
        )}
      >
        <line
          x1={x0}
          y1={yTop + 8}
          x2={xEnd}
          y2={yTop + 8}
          stroke="var(--line)"
          strokeOpacity="0.08"
        />
        <line
          x1={x0}
          y1={(yTop + zeroY) / 2}
          x2={xEnd}
          y2={(yTop + zeroY) / 2}
          stroke="var(--line)"
          strokeOpacity="0.08"
        />
        <line
          x1={x0}
          y1={zeroY}
          x2={xEnd}
          y2={zeroY}
          stroke="var(--accent-soft)"
          strokeOpacity="0.45"
          strokeDasharray="4 4"
        />
        <line x1={x0} y1={startY} x2={xEnd} y2={startY} stroke="var(--line)" strokeOpacity="0.08" />

        {Math.abs(zeroY - (yTop + 8)) > 14 && (
          <text
            x="38"
            y={yTop + 12}
            textAnchor="end"
            className="fill-muted text-[10.5px] tabular-nums"
          >
            {formatCompactJuta(series.maxY)}
          </text>
        )}
        <text x="38" y={zeroY + 4} textAnchor="end" className="fill-strong text-[10.5px] font-bold">
          Rp 0
        </text>
        {Math.abs(startY - zeroY) > 14 && (
          <text
            x="38"
            y={startY + 4}
            textAnchor="end"
            className="fill-danger text-[10.5px] tabular-nums"
          >
            {formatCompactJuta(modalVal)}
          </text>
        )}

        <polygon points={deficitPolygon} fill="var(--danger)" fillOpacity="0.16" />
        {profitPolygon && (
          <polygon points={profitPolygon} fill="var(--success)" fillOpacity="0.16" />
        )}

        <polyline
          points={pessCoords.join(" ")}
          fill="none"
          stroke="var(--accent-soft)"
          strokeOpacity="0.6"
          strokeWidth="1.7"
          strokeDasharray="4 4"
        />
        <polyline
          points={targetCoords.join(" ")}
          fill="none"
          stroke={series.points[12]!.target >= 0 ? "var(--success)" : "var(--warning)"}
          strokeWidth="2.5"
          strokeLinecap="round"
        />

        {bepX !== null && series.bepMonth !== null && (
          <g>
            <circle
              cx={bepX}
              cy={zeroY}
              r="5"
              fill="var(--strong)"
              stroke="var(--success)"
              strokeWidth="2.5"
            />
            <rect
              x={Math.max(x0 + 4, Math.min(xEnd - 96, bepX - 42))}
              y={Math.max(4, zeroY - 30)}
              width="92"
              height="20"
              rx="10"
              fill="var(--surface-2)"
              stroke="var(--success)"
              strokeOpacity="0.55"
            />
            <text
              x={Math.max(x0 + 50, Math.min(xEnd - 50, bepX + 4))}
              y={Math.max(17, zeroY - 17)}
              textAnchor="middle"
              className="fill-success text-[10.5px] font-bold tabular-nums"
            >
              {tx(locale, "Impas", "Break-even")} {formatNumber(series.bepMonth, 1, locale)}{" "}
              {tx(locale, "bln", "mo")}
            </text>
          </g>
        )}

        {[0, 3, 6, 9, 12].map((month) => (
          <text
            key={month}
            x={toX(month)}
            y="168"
            textAnchor={month === 0 ? "start" : month === 12 ? "end" : "middle"}
            className="fill-muted text-[10.5px] font-medium"
          >
            B{month}
          </text>
        ))}
      </svg>

      <div className="mt-1 flex flex-wrap items-center gap-4 text-[11px]">
        <span className="inline-flex items-center gap-1.5 font-medium text-body">
          <span className="h-2 w-2 rounded-full bg-success" aria-hidden="true" />
          <span>{targetLegend ?? "Target"}</span>
        </span>
        <span className="inline-flex items-center gap-1.5 font-medium text-muted">
          <span className="h-0.5 w-3.5 bg-accent-soft/75" aria-hidden="true" />
          <span>{pessimisticLegend ?? tx(locale, "Pesimis (60%)", "Pessimistic (60%)")}</span>
        </span>
      </div>
    </div>
  );
}

/** Spatial concentric radius scatter plot of competitors & demand POIs (Offline L4). */
export function SpatialRadiusScatterChart({
  radiusKm,
  points,
  osmCount,
  manualCount,
  demandCount,
}: {
  radiusKm: number;
  points: SpatialPoint[];
  osmCount: number;
  manualCount: number;
  demandCount: number;
}) {
  const { locale } = useLocale();
  const cx = 120;
  const cy = 96;
  const maxR = 70;

  return (
    <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
      <div className="relative overflow-hidden rounded-2xl border border-line/10 bg-canvas/85 p-2">
        <span className="absolute left-2.5 top-2 text-[10.5px] font-bold tabular-nums text-accent-soft">
          {formatNumber(radiusKm * 0.5, 1, locale)} · {formatNumber(radiusKm, 1, locale)} km
        </span>
        <svg
          viewBox="0 0 240 184"
          className="mx-auto h-[176px] w-full"
          role="img"
          aria-label={tx(
            locale,
            "Peta sebaran titik kompetitor dan pendorong permintaan",
            "Competitor and demand driver distribution map",
          )}
        >
          <line x1={cx} y1="6" x2={cx} y2="178" stroke="var(--line)" strokeOpacity="0.08" />
          <line x1="12" y1={cy} x2="228" y2={cy} stroke="var(--line)" strokeOpacity="0.08" />
          <circle
            cx={cx}
            cy={cy}
            r={maxR}
            fill="var(--accent)"
            fillOpacity="0.07"
            stroke="var(--accent-soft)"
            strokeOpacity="0.35"
          />
          <circle
            cx={cx}
            cy={cy}
            r={maxR * 0.52}
            fill="var(--accent-soft)"
            fillOpacity="0.06"
            stroke="var(--accent-soft)"
            strokeOpacity="0.4"
            strokeDasharray="4 4"
          />

          {points.slice(0, 48).map((pt) => {
            const px = cx + pt.nx * maxR;
            const py = cy + pt.ny * maxR;
            const color =
              pt.kind === "manual"
                ? "var(--warning)"
                : pt.kind === "demand"
                  ? "var(--success)"
                  : "var(--accent-soft)";
            const radius = pt.kind === "osm" ? 3.3 : 4;
            return (
              <circle key={pt.id} cx={px} cy={py} r={radius} fill={color} fillOpacity="0.92" />
            );
          })}

          <circle cx={cx} cy={cy} r="13" fill="var(--accent)" fillOpacity="0.25" />
          <circle
            cx={cx}
            cy={cy}
            r="5"
            fill="var(--strong)"
            stroke="var(--accent)"
            strokeWidth="2.5"
          />
        </svg>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] tabular-nums">
        <span className="inline-flex items-center gap-1.5 text-muted">
          <span className="h-2 w-2 rounded-full bg-accent-soft" aria-hidden="true" />
          <span>{osmCount} OSM</span>
        </span>
        <span className="inline-flex items-center gap-1.5 text-muted">
          <span className="h-2 w-2 rounded-full bg-warning" aria-hidden="true" />
          <span>{manualCount} Manual</span>
        </span>
        <span className="inline-flex items-center gap-1.5 font-semibold text-success">
          <span className="h-2 w-2 rounded-full bg-success" aria-hidden="true" />
          <span>
            {demandCount} {tx(locale, "Pendorong", "Drivers")}
          </span>
        </span>
      </div>
    </div>
  );
}

/** 5-bucket marketplace competitor price distribution histogram (Online L4). */
export function PriceHistogramChart({
  buckets,
  totalSkus,
  plannedLabel,
  medianLabel,
}: {
  buckets: HistogramBucket[];
  totalSkus: number;
  plannedLabel: string;
  medianLabel: string;
}) {
  const maxCount = Math.max(1, ...buckets.map((b) => b.count));
  const peakCount = Math.max(0, ...buckets.map((b) => b.count));

  return (
    <div className="flex flex-1 flex-col justify-between gap-2">
      <div className="rounded-2xl border border-line/10 bg-canvas/75 p-3">
        <div className="flex h-[150px] items-end justify-between gap-2 border-b border-line/15 pb-2 pt-5">
          {buckets.map((bucket) => {
            const heightPx =
              bucket.count === 0 ? 6 : Math.max(16, Math.round((bucket.count / maxCount) * 96));
            const isPeak = bucket.count > 0 && bucket.count === peakCount;
            const barClass = bucket.hasPlanned
              ? "bg-accent border border-accent-soft"
              : bucket.hasMedian
                ? "bg-success"
                : "bg-raised-hover";
            return (
              <div key={bucket.index} className="flex flex-1 flex-col items-center gap-1">
                <span
                  className={cn(
                    "text-[11px] font-bold tabular-nums",
                    isPeak
                      ? "text-accent-soft"
                      : bucket.hasPlanned
                        ? "text-accent-soft"
                        : bucket.hasMedian
                          ? "text-success"
                          : "text-muted",
                  )}
                >
                  {bucket.count > 0 ? `${bucket.count} SKU` : ""}
                </span>
                <div
                  className={cn(
                    "w-full max-w-[30px] rounded-t-md rounded-b-[2px]",
                    barClass,
                    isPeak && !bucket.hasPlanned && !bucket.hasMedian && "bg-accent",
                    isPeak && "dashboard-peak-bar",
                  )}
                  style={{ height: `${heightPx}px` }}
                />
              </div>
            );
          })}
        </div>
        <div className="mt-2 grid grid-cols-5 gap-1 text-center text-[11px] tabular-nums">
          {buckets.map((bucket) => {
            const isPeak = bucket.count > 0 && bucket.count === peakCount;
            return (
              <span
                key={bucket.index}
                className={cn(
                  "truncate",
                  isPeak
                    ? "font-bold text-strong"
                    : bucket.hasPlanned
                      ? "font-bold text-strong"
                      : bucket.hasMedian
                        ? "font-bold text-success"
                        : "text-muted",
                )}
              >
                {bucket.shortLabel}
              </span>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] tabular-nums text-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-accent" aria-hidden="true" />
          <span>{plannedLabel}</span>
        </span>
        <span className="inline-flex items-center gap-1.5 text-success">
          <span className="h-2 w-2 rounded-full bg-success" aria-hidden="true" />
          <span>{medianLabel}</span>
        </span>
        <span>{totalSkus} SKU</span>
      </div>
    </div>
  );
}

/** Multi-segment SVG donut + right-hand proportional progress bars (R-Top). */
export function DonutCompositionChart({
  segments,
  centerValue,
  centerLabel,
}: {
  segments: DonutSegment[];
  centerValue: string;
  centerLabel: string;
}) {
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const maxPct = Math.max(1, ...segments.map((s) => s.pct));
  const donutArcs = segments.map((seg, index) => {
    const pct = Math.max(0, seg.pct);
    const priorPct = segments.slice(0, index).reduce((sum, prev) => sum + Math.max(0, prev.pct), 0);
    return {
      label: seg.label,
      color: seg.color,
      dashLen: (pct / 100) * circumference,
      offset: -(priorPct / 100) * circumference,
      isPeak: seg.pct === maxPct,
    };
  });

  return (
    <div className="@container flex min-w-0 flex-1 flex-col justify-center rounded-2xl border border-line/10 bg-canvas/75 p-3">
      <div className="grid w-full min-w-0 grid-cols-1 items-center gap-3.5 @[290px]:grid-cols-[108px_minmax(0,1fr)]">
        <div className="relative mx-auto flex h-[106px] w-[106px] shrink-0 items-center justify-center">
          <svg
            viewBox="0 0 116 116"
            className="h-full w-full -rotate-90"
            role="img"
            aria-label={`${centerLabel}: ${centerValue}`}
          >
            <circle
              cx="58"
              cy="58"
              r={radius}
              fill="none"
              stroke="var(--raised)"
              strokeWidth="15"
            />
            {donutArcs.map((arc) => {
              if (arc.dashLen <= 0) return null;
              return (
                <circle
                  key={arc.label}
                  cx="58"
                  cy="58"
                  r={radius}
                  fill="none"
                  stroke={arc.color}
                  strokeWidth="15"
                  strokeDasharray={`${arc.dashLen} ${circumference}`}
                  strokeDashoffset={arc.offset}
                  style={arc.isPeak ? { filter: "drop-shadow(0 0 5px var(--accent))" } : undefined}
                />
              );
            })}
          </svg>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-2 text-center">
            <span className="text-base font-bold leading-none tabular-nums text-strong">
              {centerValue}
            </span>
            <span className="mt-1 text-[10px] font-medium text-muted">{centerLabel}</span>
          </div>
        </div>

        <div className="min-w-0 space-y-2">
          {segments.map((seg) => {
            const barPct = Math.max(8, Math.round((seg.pct / maxPct) * 100));
            const isPeak = seg.pct === maxPct;
            return (
              <div key={seg.label} className="min-w-0 space-y-1">
                <div className="flex min-w-0 items-center justify-between gap-2 text-[11px]">
                  <span
                    title={seg.label}
                    className={cn(
                      "inline-flex min-w-0 flex-1 items-center gap-1.5 text-body",
                      isPeak ? "font-semibold" : "font-medium",
                    )}
                  >
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: seg.color }}
                      aria-hidden="true"
                    />
                    <span className="truncate">{seg.label}</span>
                  </span>
                  <span
                    className="shrink-0 font-bold tabular-nums"
                    style={{ color: isPeak ? "var(--accent-soft)" : seg.color }}
                  >
                    {seg.pct}%
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-raised">
                  <div
                    className={cn("h-full rounded-full", isPeak && "dashboard-peak-bar")}
                    style={{ width: `${barPct}%`, backgroundColor: seg.color }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export type ColumnSeriesConfig = {
  key: "a" | "b" | "c";
  label: string;
  color: string;
};

export type GroupedColumnGroup = {
  label: string;
  highlight?: boolean;
  callout?: string;
  a: number;
  b: number;
  c: number;
};

/** 3-group × 3-bar vertical comparison chart for revenue/cost/profit sensitivity (R-Bottom). */
export function SensitivityColumnsChart({
  groups,
  seriesConfig,
  formatYTick,
}: {
  groups: GroupedColumnGroup[];
  seriesConfig: readonly [ColumnSeriesConfig, ColumnSeriesConfig, ColumnSeriesConfig];
  formatYTick?: (value: number) => string;
}) {
  const { locale } = useLocale();
  const resolveYTick =
    formatYTick ??
    ((v: number) => formatCompactIdr(v, locale, { unit: "m", maxFractionDigits: 0 }));
  const maxVal = Math.max(
    1,
    ...groups.flatMap((g) => [Math.max(0, g.a), Math.max(0, g.b), Math.max(0, g.c)]),
  );
  const peakValue = Math.max(
    0,
    ...groups.flatMap((g) => [Math.max(0, g.a), Math.max(0, g.b), Math.max(0, g.c)]),
  );
  const ticks = [maxVal, Math.round(maxVal * 0.66), Math.round(maxVal * 0.33), 0];

  return (
    <div className="flex min-w-0 flex-1 flex-col justify-between rounded-2xl border border-line/10 bg-canvas/75 p-3">
      <div className="grid min-w-0 grid-cols-[34px_minmax(0,1fr)] gap-2">
        <div className="flex h-[152px] flex-col justify-between text-right text-[10.5px] font-medium tabular-nums text-muted">
          {ticks.map((tick, idx) => (
            <span key={idx} className="truncate">
              {resolveYTick(tick)}
            </span>
          ))}
        </div>

        <div className="grid h-[152px] min-w-0 grid-cols-3 items-end gap-1.5 border-b border-line/15 pb-1.5">
          {groups.map((group) => {
            const values = [
              { val: group.a, color: seriesConfig[0].color },
              { val: group.b, color: seriesConfig[1].color },
              { val: group.c, color: seriesConfig[2].color },
            ];
            return (
              <div
                key={group.label}
                className={cn(
                  "flex h-full min-w-0 flex-col justify-end rounded-xl px-1 pt-1.5",
                  group.highlight && "border border-accent-soft/25 bg-surface-2/80",
                )}
              >
                {group.callout && (
                  <span
                    title={group.callout}
                    className="mb-1 w-full truncate text-center text-[10.5px] font-bold tabular-nums text-success"
                  >
                    {group.callout}
                  </span>
                )}
                <div className="flex h-[108px] w-full items-end justify-center gap-1">
                  {values.map((bar, idx) => {
                    const heightPx = Math.max(4, Math.round((Math.max(0, bar.val) / maxVal) * 100));
                    const isPeak = bar.val > 0 && bar.val === peakValue;
                    return (
                      <div
                        key={idx}
                        title={resolveYTick(bar.val)}
                        className={cn(
                          "w-2 flex-1 max-w-[11px] rounded-t-[4px] rounded-b-[2px]",
                          isPeak && "dashboard-peak-bar",
                        )}
                        style={{ height: `${heightPx}px`, backgroundColor: bar.color }}
                      />
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-1.5 grid min-w-0 grid-cols-[34px_minmax(0,1fr)] gap-2">
        <span />
        <div className="grid min-w-0 grid-cols-3 gap-1.5 text-center text-[10.5px] tabular-nums">
          {groups.map((group) => (
            <span
              key={group.label}
              title={group.label}
              className={cn("truncate", group.highlight ? "font-bold text-strong" : "text-muted")}
            >
              {group.label}
            </span>
          ))}
        </div>
      </div>

      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-x-2.5 gap-y-1 border-t border-line/8 pt-2 text-[10.5px]">
        {seriesConfig.map((item) => (
          <span key={item.key} className="inline-flex items-center gap-1.5 font-medium text-body">
            <span
              className="h-2 w-2 shrink-0 rounded-full"
              style={{ backgroundColor: item.color }}
              aria-hidden="true"
            />
            <span>{item.label}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

export type BulletMetricRow = {
  label: string;
  pct: number;
  color: string;
  targetPct?: number;
};

/** Full-height right-column card pairing 4 bullet readiness metrics with expanded AI takeaways. */
export function ReadinessAiTallCard({
  bullets,
  advice,
  permitsSummary,
}: {
  bullets: BulletMetricRow[];
  advice: AiAdvice | null;
  permitsSummary: string;
}) {
  const { locale } = useLocale();
  const peakPct = Math.max(
    0,
    ...bullets.map((row) =>
      Number.isFinite(row.pct) ? Math.max(0, Math.min(100, Math.round(row.pct))) : 0,
    ),
  );
  return (
    <div className="flex flex-1 flex-col gap-3">
      <div className="space-y-3 rounded-2xl border border-line/10 bg-canvas/75 p-3.5">
        {bullets.map((row) => {
          const clamped = Number.isFinite(row.pct)
            ? Math.max(0, Math.min(100, Math.round(row.pct)))
            : 0;
          const isPeak = clamped > 0 && clamped === peakPct;
          const markerStyle =
            clamped <= 0
              ? { left: "0px" }
              : clamped >= 100
                ? { left: "calc(100% - 2px)" }
                : { left: `${clamped}%`, transform: "translateX(-50%)" };
          return (
            <div key={row.label} className="space-y-1">
              <div className="flex items-center justify-between gap-2 text-[11.5px]">
                <span
                  className={cn(
                    "truncate",
                    isPeak ? "font-semibold text-strong" : "font-medium text-body",
                  )}
                >
                  {row.label}
                </span>
                <span
                  className="shrink-0 font-bold tabular-nums"
                  style={{ color: isPeak ? "var(--accent-soft)" : row.color }}
                >
                  {clamped}%
                </span>
              </div>
              <div className="relative h-2.5 w-full rounded-full bg-raised">
                <div
                  className={cn(
                    "h-full rounded-full transition-all",
                    isPeak && "dashboard-peak-bar",
                  )}
                  style={{ width: `${clamped}%`, backgroundColor: row.color }}
                />
                <span
                  aria-hidden="true"
                  className="absolute -top-0.5 h-3.5 w-[2px] rounded-full bg-strong transition-all"
                  style={markerStyle}
                />
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex flex-1 flex-col justify-between rounded-2xl border border-accent-soft/20 bg-surface-2/85 p-3.5">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent-soft">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{tx(locale, "Ringkasan AI Advisor", "AI Advisor Summary")}</span>
            </span>
            <span className="rounded-full bg-raised px-2 py-0.5 text-[10.5px] font-medium tabular-nums text-muted">
              {permitsSummary}
            </span>
          </div>

          {advice ? (
            <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-body">
              {advice.kelebihan[0] && (
                <li className="flex items-start gap-2">
                  <span
                    className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-success"
                    aria-hidden="true"
                  />
                  <span className="line-clamp-3">
                    <strong className="font-semibold text-success">
                      {tx(locale, "Kelebihan:", "Strengths:")}
                    </strong>{" "}
                    {advice.kelebihan[0]}
                  </span>
                </li>
              )}
              {advice.risiko[0] && (
                <li className="flex items-start gap-2">
                  <span
                    className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-warning"
                    aria-hidden="true"
                  />
                  <span className="line-clamp-3">
                    <strong className="font-semibold text-warning">
                      {tx(locale, "Risiko:", "Risks:")}
                    </strong>{" "}
                    {advice.risiko[0]}
                  </span>
                </li>
              )}
              {advice.strategi[0] && (
                <li className="flex items-start gap-2">
                  <span
                    className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent-soft"
                    aria-hidden="true"
                  />
                  <span className="line-clamp-3">
                    <strong className="font-semibold text-accent-soft">
                      {tx(locale, "Strategi:", "Strategy:")}
                    </strong>{" "}
                    {advice.strategi[0]}
                  </span>
                </li>
              )}
            </ul>
          ) : (
            <div className="mt-3 space-y-2 text-xs leading-relaxed text-muted">
              <p>
                {tx(
                  locale,
                  "Belum ada narasi strategi AI yang dibuat untuk rencana ini. AI membaca skor, kompetitor, dan simulasi BEP Anda tanpa mengarang angka baru.",
                  "No AI strategy narrative has been generated for this plan yet. AI reads your scores, competitors, and BEP simulation without inventing new numbers.",
                )}
              </p>
              <p className="font-medium text-accent-soft">
                {tx(
                  locale,
                  "Klik kartu ini untuk konsultasi AI Advisor dan centang checklist izin usaha.",
                  "Click this card to consult AI Advisor and check off business permits.",
                )}
              </p>
            </div>
          )}
        </div>

        <p className="mt-4 border-t border-line/10 pt-2.5 text-[11px] font-medium text-accent-soft">
          {tx(
            locale,
            "Buka preview penuh AI Advisor & Checklist Izin →",
            "Open full AI Advisor & Permit Checklist →",
          )}
        </p>
      </div>
    </div>
  );
}
