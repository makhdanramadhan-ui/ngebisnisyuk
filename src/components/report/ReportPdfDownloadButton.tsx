"use client";

import { Document, Page, pdf, StyleSheet, Text, View } from "@react-pdf/renderer";
import { Download, Loader2 } from "lucide-react";
import { useState } from "react";
import type { AiAdvice } from "@/lib/ai/advisor";
import type { OsmMeta } from "@/lib/client/api";
import { CATEGORY_META } from "@/lib/client/constants";
import { formatDateId, formatNumber, formatRupiah } from "@/lib/client/format";
import { tx, useLocale, type Locale } from "@/lib/client/locale";
import type { BreakEvenResult } from "@/lib/finance/breakEven";
import type { BusinessCategory, ScoringResult } from "@/lib/scoring/types";

type ReportPdfData = {
  reportId: string;
  address: string;
  lat: number;
  lng: number;
  radiusKm: number;
  createdAt: string;
  targetCategory: BusinessCategory;
  scores: ScoringResult;
  osmMeta?: OsmMeta | null;
  simulationResult?: BreakEvenResult | null;
  aiAdvice?: AiAdvice | null;
};

const styles = StyleSheet.create({
  page: {
    backgroundColor: "#FFFFFF",
    paddingTop: 30,
    paddingHorizontal: 32,
    paddingBottom: 48,
    fontFamily: "Helvetica",
    fontSize: 9.5,
    color: "#272735",
  },
  header: {
    borderBottomWidth: 2,
    borderBottomColor: "#5266EB",
    paddingBottom: 12,
    marginBottom: 16,
  },
  brand: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#1E1E2A",
  },
  tagline: {
    fontSize: 9,
    color: "#535461",
    marginTop: 2,
  },
  metaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 10,
    gap: 8,
  },
  metaBlock: {
    flex: 1,
  },
  label: {
    fontSize: 8,
    color: "#535461",
    marginBottom: 2,
  },
  value: {
    fontSize: 9.5,
    color: "#1E1E2A",
    fontWeight: "bold",
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: "bold",
    color: "#1E1E2A",
    marginTop: 14,
    marginBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#DDDDE5",
    paddingBottom: 4,
  },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: "#F4F5F9",
    borderWidth: 1,
    borderColor: "#DDDDE5",
    paddingVertical: 5,
    paddingHorizontal: 6,
    fontWeight: "bold",
    fontSize: 8.5,
  },
  tableRow: {
    flexDirection: "row",
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderBottomWidth: 1,
    borderColor: "#DDDDE5",
    paddingVertical: 5,
    paddingHorizontal: 6,
    fontSize: 8.5,
  },
  colName: { width: "32%" },
  colScore: { width: "18%", textAlign: "right" },
  colComp: { width: "16%", textAlign: "right" },
  colDens: { width: "17%", textAlign: "right" },
  colShare: { width: "17%", textAlign: "right" },
  kpiGrid: {
    flexDirection: "row",
    gap: 8,
    marginTop: 4,
  },
  kpiBox: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#DDDDE5",
    borderRadius: 6,
    padding: 8,
    backgroundColor: "#FBFCFD",
  },
  bullet: {
    marginBottom: 3,
    lineHeight: 1.4,
  },
  footer: {
    position: "absolute",
    bottom: 20,
    left: 32,
    right: 32,
    fontSize: 8,
    color: "#535461",
    borderTopWidth: 1,
    borderTopColor: "#DDDDE5",
    paddingTop: 6,
    flexDirection: "row",
    justifyContent: "space-between",
  },
});

function ReportPdfDocument({ data, locale }: { data: ReportPdfData; locale: Locale }) {
  const sorted = [...data.scores.categories].sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
  const sourceLabel = data.osmMeta
    ? `${data.osmMeta.dataSource}${data.osmMeta.snapshotName ? ` (${data.osmMeta.snapshotName})` : ""}`
    : "OpenStreetMap";

  return (
    <Document title={`Ngebisnisyuk! - ${data.reportId}`}>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <Text style={styles.brand}>
            {tx(locale, "Ngebisnisyuk! — Laporan Perencanaan Bisnis", "Ngebisnisyuk! — Business Plan Report")}
          </Text>
          <Text style={styles.tagline}>
            {tx(locale, "Siap Membantu Bisnis Impianmu", "Ready to Build Your Dream Business")} · ID: {data.reportId} · {tx(locale, "Sumber", "Source")}: {sourceLabel}
          </Text>

          <View style={styles.metaRow}>
            <View style={styles.metaBlock}>
              <Text style={styles.label}>{tx(locale, "Lokasi Target", "Target Location")}</Text>
              <Text style={styles.value}>{data.address}</Text>
              <Text style={styles.tagline}>
                {tx(locale, "Koordinat", "Coordinates")}: {data.lat.toFixed(5)}, {data.lng.toFixed(5)} · Radius {data.radiusKm} km
              </Text>
            </View>
            <View style={styles.metaBlock}>
              <Text style={styles.label}>{tx(locale, "Fokus Usaha & Kelengkapan Data", "Focus & Data Confidence")}</Text>
              <Text style={styles.value}>{CATEGORY_META[data.targetCategory].label}</Text>
              <Text style={styles.tagline}>
                {tx(locale, "Keyakinan", "Confidence")}: {data.scores.confidence.level} ({data.scores.totalBusinesses} {tx(locale, "bisnis", "businesses")}) ·{" "}
                {formatDateId(data.createdAt, locale)}
              </Text>
            </View>
          </View>
        </View>

        <Text style={styles.sectionTitle}>
          {tx(
            locale,
            `1. Ringkasan Skor & Kepadatan ${sorted.length} Kategori Usaha`,
            `1. Score & Density Summary (${sorted.length} Categories)`,
          )}
        </Text>
        <View style={styles.tableHeader}>
          <Text style={styles.colName}>{tx(locale, "Kategori", "Category")}</Text>
          <Text style={styles.colScore}>{tx(locale, "Skor", "Score")}</Text>
          <Text style={styles.colComp}>{tx(locale, "Kompetitor", "Competitors")}</Text>
          <Text style={styles.colDens}>{tx(locale, "Kepadatan", "Density")}</Text>
          <Text style={styles.colShare}>{tx(locale, "Porsi", "Share")}</Text>
        </View>
        {sorted.map((cat) => (
          <View key={cat.category} style={styles.tableRow} wrap={false}>
            <Text style={styles.colName}>{cat.name}</Text>
            <Text style={styles.colScore}>
              {cat.score !== null
                ? `${cat.score} (${cat.label ?? ""})`
                : tx(locale, "Belum terkalibrasi", "Uncalibrated")}
            </Text>
            <Text style={styles.colComp}>{cat.competitorCount}</Text>
            <Text style={styles.colDens}>{formatNumber(cat.densityPerKm2, 2, locale)}/km2</Text>
            <Text style={styles.colShare}>{formatNumber(cat.sharePct, 1, locale)}%</Text>
          </View>
        ))}

        {data.simulationResult && (
          <View wrap={false}>
            <Text style={styles.sectionTitle}>
              {tx(locale, "2. Hasil Simulasi Modal & Balik Modal (BEP)", "2. Capital & Break-Even Simulation (BEP)")}
            </Text>
            <View style={styles.kpiGrid}>
              <View style={styles.kpiBox}>
                <Text style={styles.label}>Status</Text>
                <Text style={styles.value}>{data.simulationResult.status.toUpperCase()}</Text>
              </View>
              <View style={styles.kpiBox}>
                <Text style={styles.label}>{tx(locale, "Omzet / Bulan", "Revenue / Month")}</Text>
                <Text style={styles.value}>{formatRupiah(data.simulationResult.omzetBulanan, locale)}</Text>
              </View>
              <View style={styles.kpiBox}>
                <Text style={styles.label}>{tx(locale, "Laba Bersih / Bulan", "Net Profit / Month")}</Text>
                <Text style={styles.value}>
                  {formatRupiah(data.simulationResult.labaBersihBulanan, locale)}
                </Text>
              </View>
              <View style={styles.kpiBox}>
                <Text style={styles.label}>{tx(locale, "Estimasi BEP", "Est. Payback")}</Text>
                <Text style={styles.value}>
                  {data.simulationResult.bepBulan !== null
                    ? `${formatNumber(data.simulationResult.bepBulan, 1, locale)} ${tx(locale, "bulan", "mo")}`
                    : tx(locale, "Belum tercapai", "Unreached")}
                </Text>
              </View>
            </View>
          </View>
        )}

        {data.aiAdvice && (
          <View>
            <Text style={styles.sectionTitle}>
              {data.simulationResult ? "3." : "2."}{" "}
              {tx(locale, "Ringkasan AI Business Advisor", "AI Business Advisor Summary")}
            </Text>
            <View wrap={false}>
              <Text style={styles.label}>{tx(locale, "Kelebihan Lokasi:", "Location Strengths:")}</Text>
              {data.aiAdvice.kelebihan.map((item, i) => (
                <Text key={`k-${i}`} style={styles.bullet}>
                  • {item}
                </Text>
              ))}

              <Text style={[styles.label, { marginTop: 6 }]}>
                {tx(locale, "Risiko & Tantangan:", "Risks & Challenges:")}
              </Text>
              {data.aiAdvice.risiko.map((item, i) => (
                <Text key={`r-${i}`} style={styles.bullet}>
                  • {item}
                </Text>
              ))}

              <Text style={[styles.label, { marginTop: 6 }]}>
                {tx(locale, "Strategi Diferensiasi:", "Differentiation Strategy:")}
              </Text>
              {data.aiAdvice.strategi.map((item, i) => (
                <Text key={`s-${i}`} style={styles.bullet}>
                  • {item}
                </Text>
              ))}
            </View>

            {data.aiAdvice.rencana30Hari && data.aiAdvice.rencana30Hari.length > 0 && (
              <View style={{ marginTop: 8 }}>
                <Text style={styles.label}>{tx(locale, "Rencana Aksi 30 Hari:", "30-Day Action Plan:")}</Text>
                {data.aiAdvice.rencana30Hari.map((w, i) => (
                  <View key={`w-${i}`} wrap={false} style={{ marginBottom: 4 }}>
                    <Text style={styles.bullet}>
                      • {w.minggu}: {w.fokus} — {w.target}
                    </Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}

        <View style={styles.footer} fixed>
          <Text>
            {tx(
              locale,
              "Ngebisnisyuk! — OpenStreetMap & rumus deterministik",
              "Ngebisnisyuk! — OpenStreetMap & deterministic formulas",
            )}
          </Text>
          <Text
            render={({ pageNumber, totalPages }) =>
              tx(locale, `Halaman ${pageNumber} dari ${totalPages}`, `Page ${pageNumber} of ${totalPages}`)
            }
          />
        </View>
      </Page>
    </Document>
  );
}

export function ReportPdfDownloadButton({ data }: { data: ReportPdfData }) {
  const { locale } = useLocale();
  const [generating, setGenerating] = useState(false);

  async function handleDownload() {
    setGenerating(true);
    try {
      const blob = await pdf(<ReportPdfDocument data={data} locale={locale} />).toBlob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `ngebisnisyuk-laporan-${data.reportId}.pdf`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch {
      // Fallback to clean @media print if client PDF rendering encounters a browser quirk
      window.print();
    } finally {
      setGenerating(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleDownload}
      disabled={generating}
      className="mercury-btn-primary inline-flex h-9 items-center gap-1.5 rounded-4xl px-4 text-xs font-medium disabled:opacity-65"
    >
      {generating ? (
        <>
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          <span>{tx(locale, "Menyiapkan PDF...", "Preparing PDF...")}</span>
        </>
      ) : (
        <>
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{tx(locale, "Unduh PDF", "Download PDF")}</span>
        </>
      )}
    </button>
  );
}
