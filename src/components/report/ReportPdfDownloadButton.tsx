"use client";

import { Document, Page, pdf, StyleSheet, Text, View } from "@react-pdf/renderer";
import { Download, Loader2 } from "lucide-react";
import { useState } from "react";
import type { AiAdvice } from "@/lib/ai/advisor";
import { CATEGORY_META } from "@/lib/client/constants";
import { formatDateId, formatNumber, formatRupiah } from "@/lib/client/format";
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
  simulationResult?: BreakEvenResult | null;
  aiAdvice?: AiAdvice | null;
};

const styles = StyleSheet.create({
  page: {
    backgroundColor: "#FFFFFF",
    padding: 32,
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

function ReportPdfDocument({ data }: { data: ReportPdfData }) {
  const sorted = [...data.scores.categories].sort((a, b) => (b.score ?? -1) - (a.score ?? -1));

  return (
    <Document title={`Laporan Ngebisnisyuk! - ${data.reportId}`}>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <Text style={styles.brand}>Ngebisnisyuk! — Laporan Perencanaan Bisnis</Text>
          <Text style={styles.tagline}>
            Siap Membantu Bisnis Impianmu · ID Laporan: {data.reportId}
          </Text>

          <View style={styles.metaRow}>
            <View style={styles.metaBlock}>
              <Text style={styles.label}>Lokasi Target</Text>
              <Text style={styles.value}>{data.address}</Text>
              <Text style={styles.tagline}>
                Koordinat: {data.lat.toFixed(5)}, {data.lng.toFixed(5)} · Radius {data.radiusKm} km
              </Text>
            </View>
            <View style={styles.metaBlock}>
              <Text style={styles.label}>Fokus Usaha & Kelengkapan Data</Text>
              <Text style={styles.value}>{CATEGORY_META[data.targetCategory].label}</Text>
              <Text style={styles.tagline}>
                Keyakinan: {data.scores.confidence.level} ({data.scores.totalBusinesses} bisnis) ·{" "}
                {formatDateId(data.createdAt)}
              </Text>
            </View>
          </View>
        </View>

        <Text style={styles.sectionTitle}>
          1. Ringkasan Skor & Kepadatan {sorted.length} Kategori Usaha
        </Text>
        <View style={styles.tableHeader}>
          <Text style={styles.colName}>Kategori</Text>
          <Text style={styles.colScore}>Skor</Text>
          <Text style={styles.colComp}>Kompetitor</Text>
          <Text style={styles.colDens}>Kepadatan</Text>
          <Text style={styles.colShare}>Porsi</Text>
        </View>
        {sorted.map((cat) => (
          <View key={cat.category} style={styles.tableRow}>
            <Text style={styles.colName}>{cat.name}</Text>
            <Text style={styles.colScore}>
              {cat.score !== null ? `${cat.score} (${cat.label ?? ""})` : "Belum terkalibrasi"}
            </Text>
            <Text style={styles.colComp}>{cat.competitorCount}</Text>
            <Text style={styles.colDens}>{formatNumber(cat.densityPerKm2, 2)}/km2</Text>
            <Text style={styles.colShare}>{formatNumber(cat.sharePct, 1)}%</Text>
          </View>
        ))}

        {data.simulationResult && (
          <View>
            <Text style={styles.sectionTitle}>2. Hasil Simulasi Modal & Balik Modal (BEP)</Text>
            <View style={styles.kpiGrid}>
              <View style={styles.kpiBox}>
                <Text style={styles.label}>Status</Text>
                <Text style={styles.value}>{data.simulationResult.status.toUpperCase()}</Text>
              </View>
              <View style={styles.kpiBox}>
                <Text style={styles.label}>Omzet / Bulan</Text>
                <Text style={styles.value}>{formatRupiah(data.simulationResult.omzetBulanan)}</Text>
              </View>
              <View style={styles.kpiBox}>
                <Text style={styles.label}>Laba Bersih / Bulan</Text>
                <Text style={styles.value}>
                  {formatRupiah(data.simulationResult.labaBersihBulanan)}
                </Text>
              </View>
              <View style={styles.kpiBox}>
                <Text style={styles.label}>Estimasi BEP</Text>
                <Text style={styles.value}>
                  {data.simulationResult.bepBulan !== null
                    ? `${formatNumber(data.simulationResult.bepBulan, 1)} bulan`
                    : "Belum tercapai"}
                </Text>
              </View>
            </View>
          </View>
        )}

        {data.aiAdvice && (
          <View>
            <Text style={styles.sectionTitle}>
              {data.simulationResult ? "3." : "2."} Ringkasan AI Business Advisor
            </Text>
            <Text style={styles.label}>Kelebihan Lokasi:</Text>
            {data.aiAdvice.kelebihan.map((item, i) => (
              <Text key={`k-${i}`} style={styles.bullet}>
                • {item}
              </Text>
            ))}

            <Text style={[styles.label, { marginTop: 6 }]}>Risiko & Tantangan:</Text>
            {data.aiAdvice.risiko.map((item, i) => (
              <Text key={`r-${i}`} style={styles.bullet}>
                • {item}
              </Text>
            ))}

            <Text style={[styles.label, { marginTop: 6 }]}>Strategi Diferensiasi:</Text>
            {data.aiAdvice.strategi.map((item, i) => (
              <Text key={`s-${i}`} style={styles.bullet}>
                • {item}
              </Text>
            ))}
          </View>
        )}

        <View style={styles.footer} fixed>
          <Text>Ngebisnisyuk! — Data spasial OpenStreetMap & perhitungan deterministik</Text>
          <Text>Angka dihitung oleh rumus, AI hanya menjelaskan</Text>
        </View>
      </Page>
    </Document>
  );
}

export function ReportPdfDownloadButton({ data }: { data: ReportPdfData }) {
  const [generating, setGenerating] = useState(false);

  async function handleDownload() {
    setGenerating(true);
    try {
      const blob = await pdf(<ReportPdfDocument data={data} />).toBlob();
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
          <span>Menyiapkan PDF...</span>
        </>
      ) : (
        <>
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Unduh PDF</span>
        </>
      )}
    </button>
  );
}
