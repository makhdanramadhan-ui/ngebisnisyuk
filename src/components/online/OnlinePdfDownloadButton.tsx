"use client";

import { Document, Page, pdf, StyleSheet, Text, View } from "@react-pdf/renderer";
import { Download, Loader2 } from "lucide-react";
import { useState } from "react";
import type { AiAdvice } from "@/lib/ai/advisor";
import { formatDateId, formatNumber, formatRupiah } from "@/lib/client/format";
import { tx, useLocale, type Locale } from "@/lib/client/locale";
import { computeScenarioTiers } from "@/lib/finance/scenarios";
import type { OnlineAnalysisResult, OnlineBepInput, OnlineBepResult } from "@/lib/online/types";

type OnlinePdfData = {
  analysis: OnlineAnalysisResult;
  bepInput?: OnlineBepInput | null;
  bepResult?: OnlineBepResult | null;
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
    paddingBottom: 10,
    marginBottom: 14,
  },
  brand: { fontSize: 16, fontWeight: "bold", color: "#1E1E2A" },
  tagline: { fontSize: 9, color: "#535461", marginTop: 2 },
  metaRow: { flexDirection: "row", justifyContent: "space-between", marginTop: 8, gap: 8 },
  metaBlock: { flex: 1 },
  label: { fontSize: 8, color: "#535461", marginBottom: 2 },
  value: { fontSize: 9.5, color: "#1E1E2A", fontWeight: "bold" },
  sectionTitle: {
    fontSize: 11,
    fontWeight: "bold",
    color: "#1E1E2A",
    marginTop: 12,
    marginBottom: 6,
    borderBottomWidth: 1,
    borderBottomColor: "#DDDDE5",
    paddingBottom: 4,
  },
  kpiGrid: { flexDirection: "row", gap: 8, marginTop: 4 },
  kpiBox: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#DDDDE5",
    borderRadius: 6,
    padding: 8,
    backgroundColor: "#FBFCFD",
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
    paddingVertical: 4.5,
    paddingHorizontal: 6,
    fontSize: 8,
  },
  colName: { width: "36%" },
  colPlatform: { width: "16%" },
  colPrice: { width: "20%", textAlign: "right" },
  colSales: { width: "14%", textAlign: "right" },
  colStatus: { width: "14%", textAlign: "right" },
  bullet: { marginBottom: 3, lineHeight: 1.4 },
  footer: {
    position: "absolute",
    bottom: 18,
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

function OnlineReportPdfDocument({ data, locale }: { data: OnlinePdfData; locale: Locale }) {
  const { analysis, bepInput, bepResult, aiAdvice } = data;
  const hasMarketSample = analysis.hasMarketSample !== false && analysis.competitors.length > 0;
  const scenarios =
    bepInput && bepResult
      ? computeScenarioTiers({
          initialCapital: bepInput.modalAwal ?? 0,
          sellingPrice: analysis.plannedPrice,
          unitVariableCost: analysis.hppPerUnit + analysis.packingCostPerUnit,
          fixedMonthlyCost: bepInput.biayaTetapBulanan ?? 0,
          dailyUnits: bepInput.penjualanPerHari ?? 0,
          openDaysPerMonth: bepInput.hariBukaPerBulan ?? 30,
        })
      : null;

  return (
    <Document title={`Ngebisnisyuk! Online - ${analysis.businessIdea}`}>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <Text style={styles.brand}>
            {tx(locale, "Laporan Bisnis Online — Ngebisnisyuk!", "Online Business Report — Ngebisnisyuk!")}
          </Text>
          <Text style={styles.tagline}>
            {tx(
              locale,
              "Analisis niche marketplace, margin bersih per unit, dan proyeksi balik modal.",
              "Marketplace niche analysis, unit net margin, and break-even projection.",
            )}
          </Text>
          <View style={styles.metaRow}>
            <View style={styles.metaBlock}>
              <Text style={styles.label}>{tx(locale, "Ide Usaha & Niche", "Business Idea & Niche")}</Text>
              <Text style={styles.value}>
                {analysis.businessIdea} ({analysis.nicheLabel})
              </Text>
            </View>
            <View style={styles.metaBlock}>
              <Text style={styles.label}>{tx(locale, "Platform & Sumber Data", "Platform & Source")}</Text>
              <Text style={styles.value}>
                {analysis.platform === "keduanya" ? "Shopee & Tokopedia" : analysis.platform} ·{" "}
                {analysis.dataSource}
                {analysis.measuredConfidence ? ` [${analysis.measuredConfidence}]` : ""} (
                {analysis.retrievedAt ?? analysis.diverifikasiPada})
              </Text>
            </View>
            <View style={styles.metaBlock}>
              <Text style={styles.label}>{tx(locale, "Dibuat", "Created")}</Text>
              <Text style={styles.value}>{formatDateId(analysis.createdAt, locale)}</Text>
            </View>
          </View>
        </View>

        <Text style={styles.sectionTitle}>
          {tx(locale, "1. Skor & Ekonomi Unit", "1. Score & Unit Economics")}
        </Text>
        <View style={styles.kpiGrid} wrap={false}>
          <View style={styles.kpiBox}>
            <Text style={styles.label}>{tx(locale, "Skor Niche", "Niche Score")}</Text>
            <Text style={styles.value}>
              {analysis.score !== null ? `${analysis.score}/100` : tx(locale, "Tanpa sampel", "No sample")}
            </Text>
          </View>
          <View style={styles.kpiBox}>
            <Text style={styles.label}>{tx(locale, "Harga Rencana", "Planned Price")}</Text>
            <Text style={styles.value}>{formatRupiah(analysis.plannedPrice, locale)}</Text>
          </View>
          <View style={styles.kpiBox}>
            <Text style={styles.label}>{tx(locale, "Margin Bersih", "Net Margin")}</Text>
            <Text style={styles.value}>
              {formatRupiah(analysis.netMarginPerUnit, locale)} ({analysis.netMarginPct}%)
            </Text>
          </View>
          <View style={styles.kpiBox}>
            <Text style={styles.label}>{tx(locale, "Median Pasar", "Market Median")}</Text>
            <Text style={styles.value}>
              {hasMarketSample ? formatRupiah(analysis.priceStats.median, locale) : "—"}
            </Text>
          </View>
        </View>

        <View style={{ marginTop: 6 }} wrap={false}>
          <Text style={styles.bullet}>
            • {tx(locale, "HPP", "COGS")}: {formatRupiah(analysis.hppPerUnit, locale)} | Packing:{" "}
            {formatRupiah(analysis.packingCostPerUnit, locale)} |{" "}
            {tx(locale, "Potongan Admin", "Admin Fee")}: {analysis.marketplaceFeePct}% (
            {formatRupiah(analysis.marketplaceFeePerUnit, locale)}) |{" "}
            {tx(locale, "Iklan", "Ads")}: {analysis.adsPct}% (
            {formatRupiah(analysis.adsCostPerUnit, locale)})
          </Text>
        </View>

        <Text style={styles.sectionTitle}>
          {tx(
            locale,
            `2. Sampel Kompetitor Marketplace (${analysis.competitors.length})`,
            `2. Marketplace Competitor Samples (${analysis.competitors.length})`,
          )}
        </Text>
        {analysis.competitors.length === 0 ? (
          <Text style={styles.bullet}>
            {tx(locale, "Belum ada sampel kompetitor.", "No competitor samples available.")}
          </Text>
        ) : (
          <View>
            <View style={styles.tableHeader}>
              <Text style={styles.colName}>{tx(locale, "Produk / Toko", "Product / Shop")}</Text>
              <Text style={styles.colPlatform}>Platform</Text>
              <Text style={styles.colPrice}>{tx(locale, "Harga", "Price")}</Text>
              <Text style={styles.colSales}>{tx(locale, "Terjual / Ulasan", "Sold / Rev")}</Text>
              <Text style={styles.colStatus}>{tx(locale, "Sumber", "Source")}</Text>
            </View>
            {analysis.competitors.slice(0, 14).map((comp) => (
              <View key={comp.id} style={styles.tableRow} wrap={false}>
                <Text style={styles.colName}>{comp.name}</Text>
                <Text style={styles.colPlatform}>{comp.platform}</Text>
                <Text style={styles.colPrice}>{formatRupiah(comp.price, locale)}</Text>
                <Text style={styles.colSales}>
                  {comp.monthlySold != null
                    ? `${formatNumber(comp.monthlySold, 0, locale)} s`
                    : comp.reviewCount != null
                      ? `${formatNumber(comp.reviewCount, 0, locale)} r`
                      : "—"}
                </Text>
                <Text style={styles.colStatus}>
                  {comp.dataSource === "live" && comp.provenance?.verificationStatus === "verified"
                    ? tx(locale, "Live", "Live")
                    : comp.isManual
                      ? "Manual"
                      : comp.provenance?.sourceName?.includes("Salinan klien")
                        ? tx(locale, "Salinan", "Retained")
                        : tx(locale, "Ilustratif", "Illustrative")}
                </Text>
              </View>
            ))}
          </View>
        )}

        {bepResult && (
          <View wrap={false}>
            <Text style={styles.sectionTitle}>
              {tx(locale, "3. Simulasi Balik Modal & Skenario", "3. Break-Even & Scenarios")}
            </Text>
            <View style={styles.kpiGrid}>
              <View style={styles.kpiBox}>
                <Text style={styles.label}>{tx(locale, "Balik Modal", "Payback")}</Text>
                <Text style={styles.value}>
                  {bepResult.bepBulan !== null
                    ? `${formatNumber(bepResult.bepBulan, 1, locale)} ${tx(locale, "bln", "mo")}`
                    : tx(locale, "Belum tercapai", "Unreached")}
                </Text>
              </View>
              <View style={styles.kpiBox}>
                <Text style={styles.label}>{tx(locale, "Laba Bersih / Bln", "Net Profit / Mo")}</Text>
                <Text style={styles.value}>{formatRupiah(bepResult.labaBersihBulanan, locale)}</Text>
              </View>
              <View style={styles.kpiBox}>
                <Text style={styles.label}>{tx(locale, "Omzet / Bln", "Revenue / Mo")}</Text>
                <Text style={styles.value}>{formatRupiah(bepResult.omzetBulanan, locale)}</Text>
              </View>
            </View>
            {scenarios && (
              <View style={{ marginTop: 6 }}>
                {scenarios.map((s) => (
                  <Text key={s.id} style={styles.bullet}>
                    • {s.id.toUpperCase()} ({s.dailyUnits} {tx(locale, "unit/hr", "u/day")}):{" "}
                    {formatRupiah(s.monthlyNetProfit, locale)}/{tx(locale, "bln", "mo")}{" "}
                    {s.isLoss ? tx(locale, "[RUGI]", "[LOSS]") : s.bepMonths ? `(BEP ${s.bepMonths} ${tx(locale, "bln", "mo")})` : ""}
                  </Text>
                ))}
              </View>
            )}
          </View>
        )}

        {aiAdvice && (
          <View>
            <Text style={styles.sectionTitle}>
              {tx(locale, "4. Strategi AI & Rencana 30 Hari", "4. AI Strategy & 30-Day Plan")}
            </Text>
            <View wrap={false}>
              <Text style={styles.label}>{tx(locale, "Kelebihan", "Strengths")}</Text>
              {aiAdvice.kelebihan.map((item, idx) => (
                <Text key={`k-${idx}`} style={styles.bullet}>• {item}</Text>
              ))}
              <Text style={styles.label}>{tx(locale, "Risiko", "Risks")}</Text>
              {aiAdvice.risiko.map((item, idx) => (
                <Text key={`r-${idx}`} style={styles.bullet}>• {item}</Text>
              ))}
              <Text style={styles.label}>{tx(locale, "Strategi", "Strategy")}</Text>
              {aiAdvice.strategi.map((item, idx) => (
                <Text key={`s-${idx}`} style={styles.bullet}>• {item}</Text>
              ))}
            </View>
            {aiAdvice.rencana30Hari && aiAdvice.rencana30Hari.length > 0 && (
              <View style={{ marginTop: 6 }}>
                <Text style={styles.label}>{tx(locale, "Rencana Aksi 30 Hari", "30-Day Action Plan")}</Text>
                {aiAdvice.rencana30Hari.map((w, idx) => (
                  <View key={`w-${idx}`} wrap={false} style={{ marginBottom: 4 }}>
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
          <Text>Ngebisnisyuk! · ID {analysis.id}</Text>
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

export function OnlinePdfDownloadButton({ data }: { data: OnlinePdfData }) {
  const { locale } = useLocale();
  const [generating, setGenerating] = useState(false);

  async function handleDownload() {
    setGenerating(true);
    try {
      const blob = await pdf(<OnlineReportPdfDocument data={data} locale={locale} />).toBlob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `ngebisnisyuk-online-${data.analysis.id}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } finally {
      setGenerating(false);
    }
  }

  return (
    <button
      type="button"
      onClick={() => void handleDownload()}
      disabled={generating}
      className="mercury-btn-primary inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium disabled:opacity-60"
    >
      {generating ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
      ) : (
        <Download className="h-3.5 w-3.5" aria-hidden="true" />
      )}
      <span>{generating ? tx(locale, "Menyiapkan PDF...", "Preparing PDF...") : tx(locale, "Unduh PDF", "Download PDF")}</span>
    </button>
  );
}
