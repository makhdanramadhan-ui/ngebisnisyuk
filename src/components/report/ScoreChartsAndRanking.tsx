"use client";

import { Award, ChevronDown, ChevronUp, HelpCircle, Info, X } from "lucide-react";
import { useMemo, useState } from "react";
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
import type { BusinessCategory, CategoryScoreResult, ScoringResult } from "@/lib/scoring/types";

type ScoreChartsAndRankingProps = {
  scores: ScoringResult;
  targetCategory: BusinessCategory;
  onSelectCategory?: (category: BusinessCategory) => void;
};

export function ScoreChartsAndRanking({
  scores,
  targetCategory,
  onSelectCategory,
}: ScoreChartsAndRankingProps) {
  const [expandedCat, setExpandedCat] = useState<BusinessCategory | null>(targetCategory);
  const [showFormulaModal, setShowFormulaModal] = useState(false);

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

  const chartData = useMemo(
    () =>
      scores.categories.map((c) => ({
        category: c.category,
        name: CATEGORY_META[c.category].shortLabel,
        fullName: c.name,
        densityPerKm2: Number(c.densityPerKm2.toFixed(2)),
        sharePct: Number(c.sharePct.toFixed(1)),
        competitorCount: c.competitorCount,
        color: CATEGORY_META[c.category].color,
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
      return `${cat.competitorCount} kompetitor terdeteksi di radius ${scores.radiusKm} km.`;
    }
    return `Didukung ${active.map((f) => `${f.label.replace(" (/100 bangunan)", "")} (${f.count})`).join(" & ")}, dengan ${cat.competitorCount} kompetitor.`;
  }

  return (
    <div className="space-y-6">
      {/* Rekomendasi Peluang Usaha (Top 3-5) */}
      <section className="mercury-card rounded-3xl p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.06em] text-[#5266EB]">
              <Award className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Rekomendasi Peluang Usaha</span>
            </div>
            <h3 className="mt-1 text-lg font-[480] text-[#1E1E2A] sm:text-xl">
              4 Kategori Paling Menjanjikan di Titik Ini
            </h3>
          </div>

          <button
            type="button"
            onClick={() => setShowFormulaModal(true)}
            className="mercury-btn-frosted inline-flex h-9 items-center gap-1.5 rounded-4xl px-3.5 text-xs font-medium text-[#272735]"
          >
            <HelpCircle className="h-3.5 w-3.5 text-[#5266EB]" aria-hidden="true" />
            <span>Bagaimana Skor Dihitung?</span>
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {topRecommendations.map((cat, idx) => {
            const meta = CATEGORY_META[cat.category];
            const tone = getScoreTone(cat.score, cat.label);
            const isTarget = cat.category === targetCategory;
            return (
              <div
                key={cat.category}
                className={cn(
                  "flex flex-col justify-between rounded-2xl border p-4 transition-colors",
                  isTarget ? "border-[#5266EB] bg-[#5266EB0F]" : "border-[#70739324] bg-[#FBFCFD]",
                )}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[#535461]">#{idx + 1}</span>
                    <span
                      className={cn(
                        "rounded-full border px-2 py-0.5 text-[11px] font-medium tabular-nums",
                        tone.bg,
                        tone.text,
                        tone.border,
                      )}
                    >
                      {cat.score !== null ? `${cat.score}/100` : "Belum terkalibrasi"}
                    </span>
                  </div>

                  <div className="mt-2.5 flex items-center gap-2">
                    <span
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl"
                      style={{ backgroundColor: meta.softBg, color: meta.color }}
                    >
                      <CategoryIcon category={cat.category} className="h-4 w-4" />
                    </span>
                    <h4 className="text-sm font-medium text-[#1E1E2A]">{cat.name}</h4>
                  </div>

                  <p className="mt-2.5 text-xs leading-relaxed text-[#535461]">
                    {getTopReasons(cat)}
                  </p>
                </div>

                {onSelectCategory && !isTarget && (
                  <button
                    type="button"
                    onClick={() => onSelectCategory(cat.category)}
                    className="mt-3 text-left text-xs font-medium text-[#5266EB] hover:text-[#4354C8]"
                  >
                    Jadikan kategori fokus →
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
          <h3 className="text-base font-medium text-[#1E1E2A]">Kepadatan Kompetitor per km²</h3>
          <p className="mt-0.5 text-xs text-[#535461]">
            Jumlah kompetitor dibagi luas lingkaran radius ({scores.radiusKm} km)
          </p>

          <div className="mt-4 h-[290px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                layout="vertical"
                margin={{ top: 4, right: 20, left: 10, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#DDDDE5" horizontal={false} />
                <XAxis
                  type="number"
                  tick={{ fill: "#535461", fontSize: 12 }}
                  axisLine={{ stroke: "#DDDDE5" }}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={84}
                  tick={{ fill: "#272735", fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: "#F4F5F9" }}
                  contentStyle={{
                    borderRadius: 12,
                    border: "1px solid #70739338",
                    boxShadow: "0 10px 16px rgba(28,28,35,.04), 0 0 3px rgba(28,28,35,.09)",
                    fontSize: 12,
                  }}
                  formatter={(value) => [`${formatNumber(Number(value), 2)} / km²`, "Kepadatan"]}
                />
                <Bar dataKey="densityPerKm2" radius={[0, 6, 6, 0]} barSize={18}>
                  {chartData.map((entry) => (
                    <Cell key={entry.category} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="mercury-card rounded-3xl p-5 sm:p-6">
          <h3 className="text-base font-medium text-[#1E1E2A]">Porsi Kategori Kompetitor (%)</h3>
          <p className="mt-0.5 text-xs text-[#535461]">
            Persentase tiap kategori terhadap total {scores.totalBusinesses} bisnis terdeteksi
          </p>

          <div className="mt-4 h-[290px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                layout="vertical"
                margin={{ top: 4, right: 20, left: 10, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#DDDDE5" horizontal={false} />
                <XAxis
                  type="number"
                  tick={{ fill: "#535461", fontSize: 12 }}
                  axisLine={{ stroke: "#DDDDE5" }}
                  tickLine={false}
                  unit="%"
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={84}
                  tick={{ fill: "#272735", fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: "#F4F5F9" }}
                  contentStyle={{
                    borderRadius: 12,
                    border: "1px solid #70739338",
                    boxShadow: "0 10px 16px rgba(28,28,35,.04), 0 0 3px rgba(28,28,35,.09)",
                    fontSize: 12,
                  }}
                  formatter={(value) => [`${formatNumber(Number(value), 1)}%`, "Porsi"]}
                />
                <Bar dataKey="sharePct" radius={[0, 6, 6, 0]} barSize={18}>
                  {chartData.map((entry) => (
                    <Cell key={entry.category} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <p className="mt-2 flex items-start gap-1.5 text-[11px] text-[#535461]">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#007F95]" aria-hidden="true" />
            <span>
              Catatan: Satu lokasi OpenStreetMap dapat memiliki lebih dari satu tag usaha (mis. kafe
              sekaligus restoran), sehingga jumlah persentase ({formatNumber(totalSharePct, 0)}%)
              dapat melebihi 100%.
            </span>
          </p>
        </div>
      </section>

      {/* Full 8-Category Ranking & Factor Breakdown */}
      <section className="mercury-card rounded-3xl p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <h3 className="text-lg font-[480] text-[#1E1E2A]">
              Rincian Skor & Faktor Permintaan (8 Kategori)
            </h3>
            <p className="mt-0.5 text-xs text-[#535461]">
              Klik salah satu kategori untuk melihat kontribusi 6 sumber permintaan (Kampus,
              Sekolah, Kantor, Permukiman, Faskes, Transportasi).
            </p>
          </div>
        </div>

        <div className="mt-4 space-y-2.5">
          {sortedCategories.map((cat) => {
            const meta = CATEGORY_META[cat.category];
            const tone = getScoreTone(cat.score, cat.label);
            const isOpen = expandedCat === cat.category;
            const isTarget = cat.category === targetCategory;

            return (
              <div
                key={cat.category}
                className={cn(
                  "overflow-hidden rounded-2xl border transition-colors",
                  isTarget ? "border-[#5266EB]/60 bg-[#5266EB08]" : "border-[#70739324] bg-white",
                )}
              >
                <button
                  type="button"
                  onClick={() => setExpandedCat(isOpen ? null : cat.category)}
                  aria-expanded={isOpen}
                  className="flex w-full flex-wrap items-center justify-between gap-3 px-4 py-3.5 text-left hover:bg-[#F4F5F9]/60"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                      style={{ backgroundColor: meta.softBg, color: meta.color }}
                    >
                      <CategoryIcon category={cat.category} className="h-4 w-4" />
                    </span>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-[#1E1E2A]">{cat.name}</span>
                        {isTarget && (
                          <span className="rounded-full bg-[#5266EB] px-2 py-0.5 text-[10px] font-medium text-white">
                            Fokus Anda
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-[#535461] tabular-nums">
                        {cat.competitorCount} kompetitor
                        {cat.manualCompetitorCount > 0
                          ? ` (${cat.manualCompetitorCount} manual)`
                          : ""}{" "}
                        · {formatNumber(cat.densityPerKm2, 2)}/km² · {formatNumber(cat.sharePct, 1)}
                        %
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="hidden text-right text-xs text-[#535461] tabular-nums sm:block">
                      <span>D: {formatNumber(cat.demand, 2)}</span>
                      <span className="mx-1.5 text-[#C3C3CC]">|</span>
                      <span>S: {formatNumber(cat.supply, 2)}</span>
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

                    {isOpen ? (
                      <ChevronUp className="h-4 w-4 text-[#535461]" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-[#535461]" aria-hidden="true" />
                    )}
                  </div>
                </button>

                {isOpen && (
                  <div className="border-t border-[#70739324] bg-[#FBFCFD] px-4 py-4">
                    <div className="mb-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-[#535461] tabular-nums">
                      <span>
                        Permintaan (<strong className="text-[#1E1E2A]">D</strong>):{" "}
                        {formatNumber(cat.demand, 2)}
                      </span>
                      <span>
                        Persaingan (<strong className="text-[#1E1E2A]">S</strong>):{" "}
                        {formatNumber(cat.supply, 2)}
                      </span>
                      <span>
                        Rasio (<strong className="text-[#1E1E2A]">R = D/(S+1)</strong>):{" "}
                        {formatNumber(cat.ratio, 2)}
                      </span>
                      <span>
                        Kalibrasi (<strong className="text-[#1E1E2A]">K</strong>):{" "}
                        {cat.calibrationK !== null
                          ? formatNumber(cat.calibrationK, 2)
                          : "Belum ada"}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                      {cat.factors.map((factor) => (
                        <div
                          key={factor.source}
                          className="flex items-center justify-between rounded-xl border border-[#70739324] bg-white px-3 py-2 text-xs"
                        >
                          <div>
                            <p className="font-medium text-[#1E1E2A]">{factor.label}</p>
                            <p className="text-[11px] text-[#535461] tabular-nums">
                              {factor.count} titik · bobot {factor.weight}
                            </p>
                          </div>
                          <span className="font-mono text-xs font-medium text-[#5266EB] tabular-nums">
                            +{formatNumber(factor.contribution, 2)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Formula Transparency Modal */}
      {showFormulaModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E1E2A]/45 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="formula-title"
        >
          <div className="mercury-card w-full max-w-[480px] rounded-3xl p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 id="formula-title" className="text-lg font-medium text-[#1E1E2A]">
                  Bagaimana Skor Dihitung?
                </h3>
                <p className="mt-0.5 text-xs text-[#535461]">
                  Prinsip Ngebisnisyuk!: angka dihitung oleh rumus deterministik, AI hanya
                  menjelaskan.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowFormulaModal(false)}
                aria-label="Tutup"
                className="rounded-full p-1.5 text-[#535461] hover:bg-[#EDEDF3]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs leading-relaxed text-[#272735]">
              <div className="rounded-xl bg-[#F4F5F9] p-3 font-mono text-[11px]">
                <p>f(d) = max(0, 1 − d / r)</p>
                <p className="mt-1">D_c = Σ w(c, g) × f(d_i)</p>
                <p className="mt-1">S_c = Σ f(d_j)</p>
                <p className="mt-1">R_c = D_c / (S_c + 1)</p>
                <p className="mt-1">Skor_c = round(100 × R_c / (R_c + K_c))</p>
              </div>

              <ul className="list-disc space-y-1.5 pl-4 text-[#535461]">
                <li>
                  <strong className="text-[#1E1E2A]">Faktor jarak f(d):</strong> Titik yang lebih
                  dekat dengan lokasi Anda punya bobot lebih besar dibanding yang di tepi radius.
                </li>
                <li>
                  <strong className="text-[#1E1E2A]">Permintaan (D):</strong> Dihitung dari 6 sumber
                  (Kampus, Sekolah, Kantor, Permukiman per 100 bangunan, Faskes, Transportasi).
                </li>
                <li>
                  <strong className="text-[#1E1E2A]">Persaingan (S):</strong> Gabungan kompetitor
                  sejenis dari OpenStreetMap dan kompetitor manual yang Anda tambahkan.
                </li>
                <li>
                  <strong className="text-[#1E1E2A]">Interpretasi skor:</strong> 60–100 Berpeluang,
                  40–59 Sedang, 0–39 Jenuh / berisiko.
                </li>
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
