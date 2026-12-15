"use client";

import { Award, ChevronDown, HelpCircle, Info, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CategoryIcon } from "@/components/ui/CategoryIcon";
import { CATEGORY_META } from "@/lib/client/constants";
import { cn, formatNumber, getScoreTone } from "@/lib/client/format";
import { tx, useLocale } from "@/lib/client/locale";
import type { BusinessCategory, CategoryScoreResult, ScoringResult } from "@/lib/scoring/types";

type ScoreChartsAndRankingProps = {
  scores: ScoringResult;
  targetCategory: BusinessCategory;
  onSelectCategory?: (category: BusinessCategory) => void;
};

const COLLAPSED_RANKING_SIZE = 8;
const CHART_CATEGORY_LIMIT = 10;

export function ScoreChartsAndRanking({
  scores,
  targetCategory,
  onSelectCategory,
}: ScoreChartsAndRankingProps) {
  const { locale } = useLocale();
  const [expandedCat, setExpandedCat] = useState<BusinessCategory | null>(targetCategory);
  const [showFormulaModal, setShowFormulaModal] = useState(false);
  const [showAllCategories, setShowAllCategories] = useState(false);

  useEffect(() => {
    if (!showFormulaModal) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setShowFormulaModal(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showFormulaModal]);

  const sortedCategories = useMemo(() => {
    return [...scores.categories].sort((a, b) => {
      if (a.score !== null && b.score !== null) {
        return b.score - a.score;
      }
      if (a.score !== null) return -1;
      if (b.score !== null) return 1;
      return b.ratio - a.ratio;
    });
  }, [scores.categories]);

  const topRecommendations = useMemo(() => sortedCategories.slice(0, 4), [sortedCategories]);

  const visibleCategories = useMemo(
    () =>
      showAllCategories
        ? sortedCategories
        : sortedCategories.filter(
            (c, index) => index < COLLAPSED_RANKING_SIZE || c.category === targetCategory,
          ),
    [showAllCategories, sortedCategories, targetCategory],
  );

  const chartData = useMemo(
    () =>
      scores.categories
        .filter((c) => c.competitorCount > 0)
        .sort((a, b) => b.competitorCount - a.competitorCount)
        .slice(0, CHART_CATEGORY_LIMIT)
        .map((c, index) => ({
          category: c.category,
          name: CATEGORY_META[c.category].shortLabel,
          fullName: c.name,
          densityPerKm2: Number(c.densityPerKm2.toFixed(2)),
          sharePct: Number(c.sharePct.toFixed(1)),
          competitorCount: c.competitorCount,
          color: `var(--chart-${(index % 5) + 1})`,
        })),
    [scores.categories],
  );

  const totalSharePct = useMemo(
    () => scores.categories.reduce((acc, c) => acc + c.sharePct, 0),
    [scores.categories],
  );

  function getTopReasons(cat: CategoryScoreResult): string {
    const active = [...cat.factors]
      .filter((f) => f.contribution > 0)
      .sort((a, b) => b.contribution - a.contribution)
      .slice(0, 2);

    if (active.length === 0) {
      return tx(
        locale,
        `${cat.competitorCount} kompetitor terdeteksi di radius ${scores.radiusKm} km.`,
        `${cat.competitorCount} competitors detected within ${scores.radiusKm} km.`,
      );
    }
    const drivers = active
      .map((f) => `${f.label.replace(" (/100 bangunan)", "")} (${f.count})`)
      .join(" & ");
    return tx(
      locale,
      `Didukung ${drivers}, dengan ${cat.competitorCount} kompetitor.`,
      `Supported by ${drivers}, with ${cat.competitorCount} competitors.`,
    );
  }

  return (
    <div className="space-y-6">
      {/* Rekomendasi Peluang Usaha (Top 3-5) */}
      <section className="mercury-card rounded-3xl p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.06em] text-accent-soft">
              <Award className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {tx(locale, "Rekomendasi Peluang Usaha", "Business Opportunity Recommendations")}
              </span>
            </div>
            <h3 className="mt-1 text-lg font-[480] text-strong sm:text-xl">
              {tx(
                locale,
                "4 Kategori Paling Menjanjikan di Titik Ini",
                "Top 4 Most Promising Categories at This Point",
              )}
            </h3>
          </div>

          <button
            type="button"
            onClick={() => setShowFormulaModal(true)}
            className="mercury-btn-frosted inline-flex h-9 items-center gap-1.5 rounded-4xl px-3.5 text-xs font-medium text-body"
          >
            <HelpCircle className="h-3.5 w-3.5 text-accent-soft" aria-hidden="true" />
            <span>{tx(locale, "Bagaimana Skor Dihitung?", "How Is the Score Calculated?")}</span>
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {topRecommendations.map((cat, idx) => {
            const meta = CATEGORY_META[cat.category];
            const tone = getScoreTone(cat.score, cat.label, locale);
            const isTarget = cat.category === targetCategory;
            return (
              <div
                key={cat.category}
                className={cn(
                  "flex flex-col justify-between rounded-2xl border p-4 transition-colors",
                  isTarget ? "border-accent bg-accent/18" : "border-line/10 bg-raised",
                )}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-muted">#{idx + 1}</span>
                    <span
                      className={cn(
                        "rounded-full border px-2 py-0.5 text-[11px] font-medium tabular-nums",
                        tone.bg,
                        tone.text,
                        tone.border,
                      )}
                    >
                      {cat.score !== null
                        ? `${cat.score}/100`
                        : tx(locale, "Belum terkalibrasi", "Not calibrated yet")}
                    </span>
                  </div>

                  <div className="mt-2.5 flex items-center gap-2">
                    <span
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl"
                      style={{ backgroundColor: `${meta.color}26`, color: meta.color }}
                    >
                      <CategoryIcon category={cat.category} className="h-4 w-4" />
                    </span>
                    <h4 className="text-sm font-medium text-strong">{cat.name}</h4>
                  </div>

                  <p className="mt-2.5 text-xs leading-relaxed text-muted">{getTopReasons(cat)}</p>
                </div>

                {onSelectCategory && !isTarget && (
                  <button
                    type="button"
                    onClick={() => onSelectCategory(cat.category)}
                    className="mt-3 text-left text-xs font-medium text-accent-soft hover:text-strong"
                  >
                    {tx(locale, "Jadikan kategori fokus →", "Set as focus category →")}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Recharts Horizontal Bar Charts */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="mercury-card rounded-3xl p-5 sm:p-6">
          <h3 className="text-base font-medium text-strong">
            {tx(locale, "Kepadatan Kompetitor per km²", "Competitor Density per km²")}
          </h3>
          <p className="mt-0.5 text-xs text-muted">
            {tx(
              locale,
              `Jumlah kompetitor dibagi luas lingkaran radius (${scores.radiusKm} km), ${CHART_CATEGORY_LIMIT} kategori terbanyak`,
              `Number of competitors divided by the radius circle area (${scores.radiusKm} km), top ${CHART_CATEGORY_LIMIT} categories`,
            )}
          </p>

          {chartData.length === 0 ? (
            <div className="mt-4 flex h-[290px] items-center justify-center rounded-2xl border border-dashed border-line/12 bg-raised/60 px-4 text-center text-xs text-muted">
              {tx(
                locale,
                "Belum ada kompetitor terdeteksi di radius ini. Tambahkan kompetitor manual di tab Peta untuk melihat grafik kepadatan.",
                "No competitors detected within this radius. Add a manual competitor in the Map tab to see the density chart.",
              )}
            </div>
          ) : (
            <div className="mt-4 h-[290px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={chartData}
                  layout="vertical"
                  margin={{ top: 4, right: 20, left: 10, bottom: 4 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="color-mix(in oklab, var(--line) 12%, transparent)"
                    horizontal={false}
                  />
                  <XAxis
                    type="number"
                    tick={{ fill: "var(--muted)", fontSize: 12 }}
                    axisLine={{ stroke: "var(--raised-hover)" }}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={104}
                    tick={{ fill: "var(--body)", fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: "color-mix(in oklab, var(--line) 6%, transparent)" }}
                    contentStyle={{
                      borderRadius: 12,
                      backgroundColor: "var(--surface)",
                      color: "var(--strong)",
                      border: "1px solid color-mix(in oklab, var(--line) 14%, transparent)",
                      boxShadow: "0 10px 16px rgba(28,28,35,.04), 0 0 3px rgba(28,28,35,.09)",
                      fontSize: 12,
                    }}
                    formatter={(value) => [
                      `${formatNumber(Number(value), 2, locale)} / km²`,
                      tx(locale, "Kepadatan", "Density"),
                    ]}
                  />
                  <Bar dataKey="densityPerKm2" radius={[0, 6, 6, 0]} barSize={18}>
                    {chartData.map((entry) => (
                      <Cell key={entry.category} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="mercury-card rounded-3xl p-5 sm:p-6">
          <h3 className="text-base font-medium text-strong">
            {tx(locale, "Porsi Kategori Kompetitor (%)", "Competitor Category Share (%)")}
          </h3>
          <p className="mt-0.5 text-xs text-muted">
            {tx(
              locale,
              `Persentase tiap kategori terhadap total ${scores.totalBusinesses} bisnis terdeteksi`,
              `Percentage of each category out of ${scores.totalBusinesses} detected businesses`,
            )}
          </p>

          {chartData.length === 0 ? (
            <div className="mt-4 flex h-[290px] items-center justify-center rounded-2xl border border-dashed border-line/12 bg-raised/60 px-4 text-center text-xs text-muted">
              {tx(
                locale,
                "Belum ada porsi kompetitor untuk ditampilkan pada lokasi ini.",
                "No competitor share to display for this location yet.",
              )}
            </div>
          ) : (
            <div className="mt-4 h-[290px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={chartData}
                  layout="vertical"
                  margin={{ top: 4, right: 20, left: 10, bottom: 4 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="color-mix(in oklab, var(--line) 12%, transparent)"
                    horizontal={false}
                  />
                  <XAxis
                    type="number"
                    tick={{ fill: "var(--muted)", fontSize: 12 }}
                    axisLine={{ stroke: "var(--raised-hover)" }}
                    tickLine={false}
                    unit="%"
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={104}
                    tick={{ fill: "var(--body)", fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: "color-mix(in oklab, var(--line) 6%, transparent)" }}
                    contentStyle={{
                      borderRadius: 12,
                      backgroundColor: "var(--surface)",
                      color: "var(--strong)",
                      border: "1px solid color-mix(in oklab, var(--line) 14%, transparent)",
                      boxShadow: "0 10px 16px rgba(28,28,35,.04), 0 0 3px rgba(28,28,35,.09)",
                      fontSize: 12,
                    }}
                    formatter={(value) => [
                      `${formatNumber(Number(value), 1, locale)}%`,
                      tx(locale, "Porsi", "Share"),
                    ]}
                  />
                  <Bar dataKey="sharePct" radius={[0, 6, 6, 0]} barSize={18}>
                    {chartData.map((entry) => (
                      <Cell key={entry.category} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          <p className="mt-2 flex items-start gap-1.5 text-[11px] text-muted">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-info" aria-hidden="true" />
            <span>
              {tx(
                locale,
                `Catatan: Satu lokasi OpenStreetMap dapat memiliki lebih dari satu tag usaha (mis. kafe sekaligus restoran), sehingga jumlah persentase (${formatNumber(totalSharePct, 0, locale)}%) dapat melebihi 100%.`,
                `Note: A single OpenStreetMap location can have more than one business tag (e.g. a cafe that is also a restaurant), so the total percentage (${formatNumber(totalSharePct, 0, locale)}%) can exceed 100%.`,
              )}
            </span>
          </p>
        </div>
      </section>

      <section className="mercury-card rounded-3xl p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <h3 className="text-lg font-[480] text-strong">
              {tx(
                locale,
                `Rincian Skor & Faktor Permintaan (${sortedCategories.length} Kategori)`,
                `Score & Demand Factor Details (${sortedCategories.length} Categories)`,
              )}
            </h3>
            <p className="mt-0.5 text-xs text-muted">
              {tx(
                locale,
                "Klik salah satu kategori untuk melihat kontribusi 6 sumber permintaan (Kampus, Sekolah, Kantor, Permukiman, Faskes, Transportasi).",
                "Click a category to see the contribution of the 6 demand sources (Campus, School, Office, Residential, Healthcare, Transportation).",
              )}
            </p>
          </div>
        </div>

        <div className="mt-4 space-y-2.5">
          {visibleCategories.map((cat) => {
            const meta = CATEGORY_META[cat.category];
            const tone = getScoreTone(cat.score, cat.label, locale);
            const isOpen = expandedCat === cat.category;
            const isTarget = cat.category === targetCategory;

            return (
              <div
                key={cat.category}
                className={cn(
                  "overflow-hidden rounded-2xl border transition-colors",
                  isTarget ? "border-accent/60 bg-accent/14" : "border-line/10 bg-raised",
                )}
              >
                <button
                  type="button"
                  onClick={() => setExpandedCat(isOpen ? null : cat.category)}
                  aria-expanded={isOpen}
                  className="flex w-full flex-wrap items-center justify-between gap-3 px-4 py-3.5 text-left hover:bg-raised/60"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                      style={{ backgroundColor: `${meta.color}26`, color: meta.color }}
                    >
                      <CategoryIcon category={cat.category} className="h-4 w-4" />
                    </span>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-strong">{cat.name}</span>
                        {isTarget && (
                          <span className="rounded-full bg-accent px-2 py-0.5 text-[10px] font-medium text-white">
                            {tx(locale, "Fokus Anda", "Your Focus")}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-muted tabular-nums">
                        {tx(
                          locale,
                          `${cat.competitorCount} kompetitor${cat.manualCompetitorCount > 0 ? ` (${cat.manualCompetitorCount} manual)` : ""} · ${formatNumber(cat.densityPerKm2, 2, locale)}/km² · ${formatNumber(cat.sharePct, 1, locale)}%`,
                          `${cat.competitorCount} competitors${cat.manualCompetitorCount > 0 ? ` (${cat.manualCompetitorCount} manual)` : ""} · ${formatNumber(cat.densityPerKm2, 2, locale)}/km² · ${formatNumber(cat.sharePct, 1, locale)}%`,
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="hidden text-right text-xs text-muted tabular-nums sm:block">
                      <span>D: {formatNumber(cat.demand, 2, locale)}</span>
                      <span className="mx-1.5 text-muted">|</span>
                      <span>S: {formatNumber(cat.supply, 2, locale)}</span>
                    </div>

                    <span
                      className={cn(
                        "rounded-full border px-2.5 py-1 text-xs font-medium tabular-nums",
                        tone.bg,
                        tone.text,
                        tone.border,
                      )}
                    >
                      {cat.score !== null ? `${cat.score} · ${tone.badgeText}` : tone.badgeText}
                    </span>

                    <ChevronDown
                      className={cn(
                        "h-4 w-4 text-muted transition-transform duration-300 ease-out",
                        isOpen && "rotate-180",
                      )}
                      aria-hidden="true"
                    />
                  </div>
                </button>

                <div
                  className={cn(
                    "grid transition-[grid-template-rows] duration-300 ease-out",
                    isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
                  )}
                >
                  <div className="overflow-hidden">
                    <div className="border-t border-line/10 bg-raised px-4 py-4">
                      <div className="mb-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-muted tabular-nums">
                        <span>
                          {tx(locale, "Permintaan", "Demand")} (
                          <strong className="text-strong">D</strong>):{" "}
                          {formatNumber(cat.demand, 2, locale)}
                        </span>
                        <span>
                          {tx(locale, "Persaingan", "Competition")} (
                          <strong className="text-strong">S</strong>):{" "}
                          {formatNumber(cat.supply, 2, locale)}
                        </span>
                        <span>
                          {tx(locale, "Rasio", "Ratio")} (
                          <strong className="text-strong">R = D/(S+1)</strong>):{" "}
                          {formatNumber(cat.ratio, 2, locale)}
                        </span>
                        <span>
                          {tx(locale, "Kalibrasi", "Calibration")} (
                          <strong className="text-strong">K</strong>):{" "}
                          {cat.calibrationK !== null
                            ? formatNumber(cat.calibrationK, 2, locale)
                            : tx(locale, "Belum ada", "Not available")}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                        {cat.factors.map((factor) => (
                          <div
                            key={factor.source}
                            className="flex items-center justify-between rounded-xl border border-line/10 bg-raised px-3 py-2 text-xs"
                          >
                            <div>
                              <p className="font-medium text-strong">{factor.label}</p>
                              <p className="text-[11px] text-muted tabular-nums">
                                {tx(
                                  locale,
                                  `${factor.count} titik · bobot ${factor.weight}`,
                                  `${factor.count} points · weight ${factor.weight}`,
                                )}
                              </p>
                            </div>
                            <span className="font-mono text-xs font-medium text-accent-soft tabular-nums">
                              +{formatNumber(factor.contribution, 2, locale)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {sortedCategories.length > COLLAPSED_RANKING_SIZE && (
          <button
            type="button"
            onClick={() => setShowAllCategories((prev) => !prev)}
            aria-expanded={showAllCategories}
            className="mercury-btn-frosted mt-4 inline-flex h-9 items-center rounded-4xl px-4 text-xs font-medium text-body"
          >
            {showAllCategories
              ? tx(locale, "Tampilkan lebih sedikit", "Show less")
              : tx(
                  locale,
                  `Tampilkan semua ${sortedCategories.length} kategori`,
                  `Show all ${sortedCategories.length} categories`,
                )}
          </button>
        )}
      </section>

      {/* Formula Transparency Modal */}
      {showFormulaModal && (
        <div
          className="animate-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-surface/45 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="formula-title"
          onClick={(event) => {
            if (event.target === event.currentTarget) setShowFormulaModal(false);
          }}
        >
          <div className="animate-pop-in mercury-card w-full max-w-[480px] rounded-3xl p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 id="formula-title" className="text-lg font-medium text-strong">
                  {tx(locale, "Bagaimana Skor Dihitung?", "How Is the Score Calculated?")}
                </h3>
                <p className="mt-0.5 text-xs text-muted">
                  {tx(
                    locale,
                    "Prinsip Ngebisnisyuk!: angka dihitung oleh rumus deterministik, AI hanya menjelaskan.",
                    "Ngebisnisyuk! principle: numbers are calculated by a deterministic formula; AI only explains.",
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowFormulaModal(false)}
                aria-label={tx(locale, "Tutup", "Close")}
                className="rounded-full p-1.5 text-muted hover:bg-raised-hover"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs leading-relaxed text-body">
              <div className="rounded-xl bg-raised p-3 font-mono text-[11px]">
                <p>f(d) = max(0, 1 − d / r)</p>
                <p className="mt-1">D_c = Σ w(c, g) × f(d_i)</p>
                <p className="mt-1">S_c = Σ f(d_j)</p>
                <p className="mt-1">R_c = D_c / (S_c + 1)</p>
                <p className="mt-1">Skor_c = round(100 × R_c / (R_c + K_c))</p>
              </div>

              <ul className="list-disc space-y-1.5 pl-4 text-muted">
                <li>
                  <strong className="text-strong">
                    {tx(locale, "Faktor jarak f(d):", "Distance factor f(d):")}
                  </strong>{" "}
                  {tx(
                    locale,
                    "Titik yang lebih dekat dengan lokasi Anda punya bobot lebih besar dibanding yang di tepi radius.",
                    "Points closer to your location carry more weight than those at the edge of the radius.",
                  )}
                </li>
                <li>
                  <strong className="text-strong">
                    {tx(locale, "Permintaan (D):", "Demand (D):")}
                  </strong>{" "}
                  {tx(
                    locale,
                    "Dihitung dari 6 sumber (Kampus, Sekolah, Kantor, Permukiman per 100 bangunan, Faskes, Transportasi).",
                    "Calculated from 6 sources (Campus, School, Office, Residential per 100 buildings, Healthcare, Transportation).",
                  )}
                </li>
                <li>
                  <strong className="text-strong">
                    {tx(locale, "Persaingan (S):", "Competition (S):")}
                  </strong>{" "}
                  {tx(
                    locale,
                    "Gabungan kompetitor sejenis dari OpenStreetMap dan kompetitor manual yang Anda tambahkan.",
                    "A combination of similar competitors from OpenStreetMap and manual competitors you add.",
                  )}
                </li>
                <li>
                  <strong className="text-strong">
                    {tx(locale, "Interpretasi skor:", "Score interpretation:")}
                  </strong>{" "}
                  {tx(
                    locale,
                    "60–100 Berpeluang, 40–59 Sedang, 0–39 Jenuh / berisiko.",
                    "60–100 Promising, 40–59 Moderate, 0–39 Saturated / risky.",
                  )}
                </li>
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
