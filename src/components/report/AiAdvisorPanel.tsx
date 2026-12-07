"use client";

import {
  AlertTriangle,
  CheckCircle2,
  Lightbulb,
  Loader2,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { useState } from "react";
import type { AiAdvice, BusinessPlanInput } from "@/lib/ai/advisor";
import { ApiClientError, requestAiAdvice } from "@/lib/client/api";
import { CATEGORY_META } from "@/lib/client/constants";
import type { BreakEvenInput } from "@/lib/finance/breakEven";
import type { BusinessCategory } from "@/lib/scoring/types";

type AiAdvisorPanelProps = {
  reportId: string;
  targetCategory: BusinessCategory;
  businessPlan: BusinessPlanInput | null;
  simulationInput?: BreakEvenInput;
  initialAdvice: AiAdvice | null;
  initialProvider?: "groq" | "gemini" | null;
  initialCached?: boolean;
  onAdviceReceived: (payload: {
    advice: AiAdvice;
    provider: "groq" | "gemini" | null;
    cached: boolean;
    withSimulation: boolean;
  }) => void;
};

export function AiAdvisorPanel({
  reportId,
  targetCategory,
  businessPlan,
  simulationInput,
  initialAdvice,
  initialProvider = null,
  initialCached = false,
  onAdviceReceived,
}: AiAdvisorPanelProps) {
  const [advice, setAdvice] = useState<AiAdvice | null>(initialAdvice);
  const [provider, setProvider] = useState<"groq" | "gemini" | null>(initialProvider);
  const [cached, setCached] = useState<boolean>(initialCached);
  const [includeSimulasi, setIncludeSimulasi] = useState<boolean>(Boolean(simulationInput));

  const [modalText, setModalText] = useState<string>(
    businessPlan?.modal ? String(businessPlan.modal) : "",
  );
  const [targetMarket, setTargetMarket] = useState<string>(businessPlan?.target ?? "");

  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  async function handleAskAi() {
    setNotice(null);
    setLoading(true);
    try {
      const cleanedModal = modalText.replace(/[^\d]/g, "");
      const modalNum = cleanedModal ? Number(cleanedModal) : undefined;
      const useSim = includeSimulasi && Boolean(simulationInput);

      const res = await requestAiAdvice(reportId, {
        jenis: CATEGORY_META[targetCategory].label,
        ...(modalNum !== undefined && !Number.isNaN(modalNum) ? { modal: modalNum } : {}),
        ...(targetMarket.trim() ? { target: targetMarket.trim() } : {}),
        ...(useSim && simulationInput ? { simulasi: simulationInput } : {}),
      });

      if (!res.available || !res.advice) {
        setNotice(
          "AI Advisor sedang tidak tersedia sementara. Skor lokasi, peta, simulasi BEP, dan checklist izin tetap dapat digunakan penuh.",
        );
        return;
      }

      setAdvice(res.advice);
      setProvider(res.provider);
      setCached(res.cached);
      onAdviceReceived({
        advice: res.advice,
        provider: res.provider,
        cached: res.cached,
        withSimulation: useSim,
      });
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 429) {
        setNotice(
          "Batas permintaan AI tercapai (maks. 10 permintaan/jam per IP). Coba lagi nanti — seluruh data skor dan simulasi tetap tersedia.",
        );
      } else {
        setNotice(
          err instanceof Error
            ? err.message
            : "Gagal menghubungi AI Advisor. Silakan coba lagi beberapa saat.",
        );
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="space-y-4">
      {/* Mercury Inverted Navy Highlight CTA Card */}
      <div className="mercury-inverted-card rounded-3xl p-5 sm:p-7">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#9CB4E8]/15 px-3 py-1 text-xs font-medium text-[#9CB4E8]">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>AI Business Advisor</span>
            </div>
            <h3 className="mt-3 text-xl font-[480] text-[#F4F5F9] sm:text-2xl">
              Ubah angka skor & simulasi menjadi strategi konkret
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-[#C3C3CC]">
              AI hanya membaca JSON hasil hitungan lokasi dan simulasi BEP Anda untuk menyusun
              kelebihan, risiko, dan strategi diferensiasi tanpa mengarang angka baru.
            </p>
          </div>

          <button
            type="button"
            onClick={handleAskAi}
            disabled={loading}
            className="mercury-btn-primary inline-flex h-12 w-full shrink-0 items-center justify-center gap-2 rounded-4xl px-6 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#9CB4E8] sm:w-auto disabled:opacity-65"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Menyusun Saran AI...</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>{advice ? "Perbarui Saran AI" : "Tanya AI Advisor"}</span>
              </>
            )}
          </button>
        </div>

        {/* Optional Plan Refinements */}
        <div className="mt-5 grid grid-cols-1 gap-3 border-t border-white/10 pt-5 sm:grid-cols-3">
          <div>
            <label htmlFor="ai-modal" className="block text-xs text-[#C3C3CC]">
              Modal Awal (Opsional, Rp)
            </label>
            <input
              id="ai-modal"
              type="text"
              inputMode="numeric"
              value={modalText}
              onChange={(e) => setModalText(e.target.value)}
              placeholder="Contoh: 15000000"
              className="mt-1 h-10 w-full rounded-xl border border-white/15 bg-[#272735] px-3 text-sm tabular-nums text-[#F4F5F9] placeholder:text-[#C3C3CC]/50 focus-visible:outline-2 focus-visible:outline-[#9CB4E8]"
            />
          </div>

          <div>
            <label htmlFor="ai-target" className="block text-xs text-[#C3C3CC]">
              Target Pembeli (Opsional)
            </label>
            <input
              id="ai-target"
              type="text"
              value={targetMarket}
              onChange={(e) => setTargetMarket(e.target.value)}
              placeholder="Contoh: Mahasiswa & pekerja"
              className="mt-1 h-10 w-full rounded-xl border border-white/15 bg-[#272735] px-3 text-sm text-[#F4F5F9] placeholder:text-[#C3C3CC]/50 focus-visible:outline-2 focus-visible:outline-[#9CB4E8]"
            />
          </div>

          <div className="flex items-end">
            <label className="flex h-10 w-full cursor-pointer items-center gap-2.5 rounded-xl border border-white/15 bg-[#272735] px-3 text-xs text-[#EDEDF3]">
              <input
                type="checkbox"
                checked={includeSimulasi && Boolean(simulationInput)}
                disabled={!simulationInput}
                onChange={(e) => setIncludeSimulasi(e.target.checked)}
                className="h-4 w-4 rounded accent-[#5266EB]"
              />
              <span className={!simulationInput ? "text-[#C3C3CC]/60" : ""}>
                {simulationInput
                  ? "Sertakan hasil simulasi BEP"
                  : "Hitung BEP dulu untuk ikutkan simulasi"}
              </span>
            </label>
          </div>
        </div>
      </div>

      {/* Graceful Fallback Notice */}
      {notice && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-2xl border border-[#FC9B6F]/30 bg-[#C45000]/20 p-4 text-xs text-[#FC9B6F]"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}

      {/* AI Advice Results */}
      {advice && (
        <div className="mercury-card rounded-3xl p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-base font-medium text-[#F4F5F9]">
              Rekomendasi Strategi — {CATEGORY_META[targetCategory].label}
            </h4>
            <div className="flex items-center gap-2 text-[11px]">
              {provider && (
                <span className="rounded-full bg-[#5266EB]/20 px-2.5 py-0.5 font-medium uppercase text-[#9CB4E8]">
                  {provider}
                </span>
              )}
              {cached && (
                <span className="rounded-full bg-[#272735]/10 px-2.5 py-0.5 text-[#C3C3CC]">
                  Tersimpan (cached)
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-2xl border border-[#77C599]/30 bg-[#188554]/18 p-4">
              <div className="flex items-center gap-2 text-sm font-medium text-[#77C599]">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Kelebihan Lokasi</span>
              </div>
              <ul className="mt-3 list-disc space-y-2 pl-4 text-xs leading-relaxed text-[#EDEDF3]">
                {advice.kelebihan.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-[#FC9B6F]/30 bg-[#C45000]/18 p-4">
              <div className="flex items-center gap-2 text-sm font-medium text-[#FC9B6F]">
                <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Risiko & Tantangan</span>
              </div>
              <ul className="mt-3 list-disc space-y-2 pl-4 text-xs leading-relaxed text-[#EDEDF3]">
                {advice.risiko.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-[#5266EB33] bg-[#5266EB]/18 p-4">
              <div className="flex items-center gap-2 text-sm font-medium text-[#9CB4E8]">
                <Lightbulb className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Strategi Diferensiasi</span>
              </div>
              <ul className="mt-3 list-disc space-y-2 pl-4 text-xs leading-relaxed text-[#EDEDF3]">
                {advice.strategi.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
