"use client";

import { AlertTriangle, Loader2, Sparkles } from "lucide-react";
import { useState } from "react";
import { AiAdviceCards } from "@/components/report/AiAdviceCards";
import type { AiAdvice, BusinessPlanInput } from "@/lib/ai/advisor";
import { ApiClientError, requestAiAdvice } from "@/lib/client/api";
import { CATEGORY_META } from "@/lib/client/constants";
import { tx, useLocale } from "@/lib/client/locale";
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
  const { locale } = useLocale();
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
          tx(
            locale,
            "AI Advisor sedang tidak tersedia sementara. Skor lokasi, peta, simulasi BEP, dan checklist izin tetap dapat digunakan penuh.",
            "AI Advisor is temporarily unavailable. Location scores, maps, BEP simulation, and the permit checklist remain fully usable.",
          ),
        );
        return;
      }

      const resolvedProvider = res.provider === "cache" ? null : res.provider;
      setAdvice(res.advice);
      setProvider(resolvedProvider);
      setCached(res.cached);
      onAdviceReceived({
        advice: res.advice,
        provider: resolvedProvider,
        cached: res.cached,
        withSimulation: useSim,
      });
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 429) {
        setNotice(
          tx(
            locale,
            "Batas permintaan AI tercapai (maks. 10 permintaan/jam per IP). Coba lagi nanti — seluruh data skor dan simulasi tetap tersedia.",
            "AI request limit reached (max. 10 requests/hour per IP). Try again later — all score and simulation data remains available.",
          ),
        );
      } else {
        setNotice(
          err instanceof Error
            ? err.message
            : tx(
                locale,
                "Gagal menghubungi AI Advisor. Silakan coba lagi beberapa saat.",
                "Failed to contact AI Advisor. Please try again in a moment.",
              ),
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
            <div className="inline-flex items-center gap-1.5 rounded-full bg-accent-soft/15 px-3 py-1 text-xs font-medium text-accent-soft">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{tx(locale, "AI Business Advisor", "AI Business Advisor")}</span>
            </div>
            <h3 className="mt-3 text-xl font-[480] text-strong sm:text-2xl">
              {tx(
                locale,
                "Ubah angka skor & simulasi menjadi strategi konkret",
                "Turn score and simulation numbers into concrete strategy",
              )}
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">
              {tx(
                locale,
                "AI hanya membaca JSON hasil hitungan lokasi dan simulasi BEP Anda untuk menyusun kelebihan, risiko, dan strategi diferensiasi tanpa mengarang angka baru.",
                "AI only reads the JSON from your location calculation and BEP simulation to compose strengths, risks, and differentiation strategy without inventing new numbers.",
              )}
            </p>
          </div>

          <button
            type="button"
            onClick={handleAskAi}
            disabled={loading}
            className="mercury-btn-primary inline-flex h-12 w-full shrink-0 items-center justify-center gap-2 rounded-4xl px-6 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-soft sm:w-auto disabled:opacity-65"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>{tx(locale, "Menyusun Saran AI...", "Building AI Advice...")}</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>
                  {advice
                    ? tx(locale, "Perbarui Saran AI", "Update AI Advice")
                    : tx(locale, "Tanya AI Advisor", "Ask AI Advisor")}
                </span>
              </>
            )}
          </button>
        </div>

        {/* Optional Plan Refinements */}
        <div className="mt-5 grid grid-cols-1 gap-3 border-t border-line/10 pt-5 sm:grid-cols-3">
          <div>
            <label htmlFor="ai-modal" className="block text-xs text-muted">
              {tx(locale, "Modal Awal (Opsional, Rp)", "Initial Capital (Optional, IDR)")}
            </label>
            <input
              id="ai-modal"
              type="text"
              inputMode="numeric"
              value={modalText}
              onChange={(e) => setModalText(e.target.value)}
              placeholder={tx(locale, "Contoh: 15000000", "Example: 15000000")}
              className="mt-1 h-10 w-full rounded-xl border border-line/15 bg-raised px-3 text-sm tabular-nums text-strong placeholder:text-muted/50 focus-visible:outline-2 focus-visible:outline-accent-soft"
            />
          </div>

          <div>
            <label htmlFor="ai-target" className="block text-xs text-muted">
              {tx(locale, "Target Pembeli (Opsional)", "Target Buyers (Optional)")}
            </label>
            <input
              id="ai-target"
              type="text"
              value={targetMarket}
              onChange={(e) => setTargetMarket(e.target.value)}
              placeholder={tx(locale, "Contoh: Mahasiswa & pekerja", "Example: Students & workers")}
              className="mt-1 h-10 w-full rounded-xl border border-line/15 bg-raised px-3 text-sm text-strong placeholder:text-muted/50 focus-visible:outline-2 focus-visible:outline-accent-soft"
            />
          </div>

          <div className="flex items-end">
            <label className="flex h-10 w-full cursor-pointer items-center gap-2.5 rounded-xl border border-line/15 bg-raised px-3 text-xs text-body">
              <input
                type="checkbox"
                checked={includeSimulasi && Boolean(simulationInput)}
                disabled={!simulationInput}
                onChange={(e) => setIncludeSimulasi(e.target.checked)}
                className="h-4 w-4 rounded accent-accent"
              />
              <span className={!simulationInput ? "text-muted/60" : ""}>
                {simulationInput
                  ? tx(locale, "Sertakan hasil simulasi BEP", "Include BEP simulation results")
                  : tx(
                      locale,
                      "Hitung BEP dulu untuk ikutkan simulasi",
                      "Calculate BEP first to include the simulation",
                    )}
              </span>
            </label>
          </div>
        </div>
      </div>

      {/* Graceful Fallback Notice */}
      {notice && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-2xl border border-warning/30 bg-warning-strong/20 p-4 text-xs text-warning"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}

      {/* AI Advice Results */}
      {advice && (
        <div className="mercury-card rounded-3xl p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-base font-medium text-strong">
              {tx(locale, "Rekomendasi Strategi", "Strategy Recommendations")} —{" "}
              {CATEGORY_META[targetCategory].label}
            </h4>
            <div className="flex items-center gap-2 text-[11px]">
              {provider && (
                <span className="rounded-full bg-accent/20 px-2.5 py-0.5 font-medium uppercase text-accent-soft">
                  {provider}
                </span>
              )}
              {cached && (
                <span className="rounded-full bg-raised px-2.5 py-0.5 text-muted">
                  {tx(locale, "Tersimpan (cached)", "Saved (cached)")}
                </span>
              )}
            </div>
          </div>

          <AiAdviceCards advice={advice} />
        </div>
      )}
    </section>
  );
}
