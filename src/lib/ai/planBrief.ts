import type { AiAdvice } from "@/lib/ai/advisor";
import { resolveCanonicalCategory } from "@/lib/client/format";
import type { BreakEvenInput, BreakEvenResult } from "@/lib/finance/breakEven";
import type { OnlineAnalysisResult, OnlineBepInput, OnlineBepResult } from "@/lib/online/types";
import { getPermitsByCategory } from "@/lib/permits/permits";
import { CATEGORY_LABELS } from "@/lib/scoring/constants";
import { getOnlinePlanForUser, type OnlinePlanRow } from "@/lib/supabase/onlinePlans";
import {
  checkReportAccess,
  getReportWithCompetitors,
  type ReportRow,
} from "@/lib/supabase/reports";
import type { PlanRef } from "./assistant";

export type PlanBrief = { title: string; note: string };

const MAX_LISTED_COMPETITORS = 60;
const MAX_LISTED_DEMAND_POINTS = 15;
const MAX_LISTED_ONLINE_COMPETITORS = 25;

function nearestFirst<T extends { distanceKm: number }>(items: T[], limit: number): T[] {
  return [...items].sort((a, b) => a.distanceKm - b.distanceKm).slice(0, limit);
}

function offlineCompetitorDigest(competitors: ReportRow["scores"]["competitors"]) {
  return nearestFirst(competitors, MAX_LISTED_COMPETITORS).map((item) => ({
    nama: item.name?.trim() || "Tanpa nama di OSM",
    jarak_km: Number(item.distanceKm.toFixed(2)),
    sumber: item.isManual ? "manual" : "OSM",
    koordinat: `${item.lat.toFixed(5)}, ${item.lng.toFixed(5)}`,
  }));
}

function demandPointDigest(points: ReportRow["scores"]["demandPoints"]) {
  return nearestFirst(points, MAX_LISTED_DEMAND_POINTS).map((item) => ({
    nama: item.name?.trim() || "Tanpa nama di OSM",
    jenis: item.source,
    jarak_km: Number(item.distanceKm.toFixed(2)),
  }));
}

function onlineCompetitorDigest(competitors: OnlineAnalysisResult["competitors"]) {
  return competitors.slice(0, MAX_LISTED_ONLINE_COMPETITORS).map((item) => ({
    produk: item.name,
    toko: item.shopName,
    platform: item.platform,
    harga: item.price,
    terjual_per_bulan: item.monthlySold ?? null,
    rating: item.rating ?? null,
    ulasan: item.reviewCount ?? null,
    sumber: item.isManual ? "manual" : (item.dataSource ?? "marketplace"),
    link: item.link ?? item.shopUrl ?? null,
  }));
}

function adviceDigest(advice: AiAdvice | null | undefined) {
  if (!advice) return undefined;
  return {
    kelebihan: advice.kelebihan.slice(0, 3),
    risiko: advice.risiko.slice(0, 3),
    strategi: advice.strategi.slice(0, 3),
  };
}

function permitDigest(permits: Array<{ nama: string; wajib: boolean }> | null | undefined) {
  return (permits ?? []).map((permit) => `${permit.nama}${permit.wajib ? " (wajib)" : ""}`);
}

export function buildOfflinePlanBrief(report: ReportRow): PlanBrief {
  const scores = report.scores;
  const plan = report.business_plan;
  const category = resolveCanonicalCategory(plan?.jenis) ?? "kafe";
  const ranked = [...scores.categories].sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
  const focus = scores.categories.find((item) => item.category === category);
  const extras = (report.extras ?? {}) as {
    simulationInput?: BreakEvenInput;
    simulationResult?: BreakEvenResult;
  };
  const title = report.title?.trim() || CATEGORY_LABELS[category];
  const sameCategoryCompetitors = scores.competitors.filter((item) => item.category === category);

  const note = {
    mode: "usaha offline berbasis lokasi",
    judul_rencana: title,
    jenis_usaha: CATEGORY_LABELS[category],
    modal_rencana: plan?.modal ?? null,
    target_pasar: plan?.target ?? null,
    lokasi: report.address ?? `${report.lat.toFixed(4)}, ${report.lng.toFixed(4)}`,
    radius_km: report.radius_km,
    keyakinan_data: scores.confidence.level,
    total_usaha_di_radius: scores.totalBusinesses,
    titik_permintaan: scores.demandPoints.length,
    kategori_fokus: focus
      ? {
          skor: focus.score,
          label: focus.label,
          peringkat: ranked.findIndex((item) => item.category === category) + 1,
          dari_kategori: ranked.length,
          kompetitor_sejenis: focus.competitorCount,
          kompetitor_manual: focus.manualCompetitorCount,
          kepadatan_per_km2: Number(focus.densityPerKm2.toFixed(2)),
          permintaan: Number(focus.demand.toFixed(2)),
        }
      : null,
    daftar_kompetitor_sejenis: {
      total: sameCategoryCompetitors.length,
      ditampilkan: Math.min(sameCategoryCompetitors.length, MAX_LISTED_COMPETITORS),
      urutan: "terdekat dulu",
      kompetitor: offlineCompetitorDigest(sameCategoryCompetitors),
    },
    sumber_permintaan_terdekat: demandPointDigest(scores.demandPoints),
    kategori_alternatif_teratas: ranked.slice(0, 3).map((item) => ({
      kategori: item.name,
      skor: item.score,
      kompetitor: item.competitorCount,
    })),
    simulasi_bep:
      extras.simulationInput && extras.simulationResult
        ? { input: extras.simulationInput, hasil: extras.simulationResult }
        : null,
    saran_ai_tersimpan: adviceDigest(report.ai_advice),
    izin_yang_perlu_disiapkan: permitDigest(getPermitsByCategory(category)),
  };

  return { title, note: JSON.stringify(note) };
}

export function buildOnlinePlanBrief(row: OnlinePlanRow): PlanBrief {
  const analysis: OnlineAnalysisResult = row.analysis;
  const extras = row.extras as {
    bepInput?: OnlineBepInput;
    bepResult?: OnlineBepResult;
    advice?: { advice?: AiAdvice };
  };
  const title = row.title?.trim() || analysis.businessIdea;

  const note = {
    mode: "toko online marketplace",
    judul_rencana: title,
    ide_usaha: analysis.businessIdea,
    niche: analysis.nicheLabel,
    platform: analysis.platform,
    sumber_data: analysis.dataSource,
    skor_peluang: analysis.score,
    status_peluang: analysis.label,
    harga_rencana: analysis.plannedPrice,
    hpp_per_unit: analysis.hppPerUnit,
    biaya_packing_per_unit: analysis.packingCostPerUnit,
    potongan_admin_pct: analysis.marketplaceFeePct,
    biaya_iklan_pct: analysis.adsPct,
    margin_bersih_per_unit: analysis.netMarginPerUnit,
    margin_bersih_pct: analysis.netMarginPct,
    harga_pasar: analysis.priceStats,
    jumlah_sampel_kompetitor: analysis.competitors.length,
    daftar_kompetitor: onlineCompetitorDigest(analysis.competitors),
    simulasi_bep:
      extras.bepInput && extras.bepResult
        ? { input: extras.bepInput, hasil: extras.bepResult }
        : null,
    saran_ai_tersimpan: adviceDigest(extras.advice?.advice),
    izin_yang_perlu_disiapkan: permitDigest(analysis.permits),
  };

  return { title, note: JSON.stringify(note) };
}

export async function loadPlanBrief(plan: PlanRef, userId: string): Promise<PlanBrief | null> {
  if (plan.type === "online") {
    const outcome = await getOnlinePlanForUser(plan.id, userId);
    return outcome.status === "ok" ? buildOnlinePlanBrief(outcome.plan) : null;
  }
  const existing = await getReportWithCompetitors(plan.id);
  if (!existing || checkReportAccess(existing.report, userId) !== "ok") return null;
  return buildOfflinePlanBrief(existing.report);
}
