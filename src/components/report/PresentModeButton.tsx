"use client";

import { ChevronLeft, ChevronRight, Presentation, X } from "lucide-react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import type { AiAdvice } from "@/lib/ai/advisor";
import { cn, formatNumber, formatRupiah } from "@/lib/client/format";
import { tx, useLocale } from "@/lib/client/locale";

export type PresentSlide = {
  title: string;
  subtitle?: string;
  metrics: Array<{ label: string; value: string; tone?: "default" | "success" | "warning" | "danger" }>;
  bullets?: string[];
  note?: string;
};

export function buildPresentationSlides(params: {
  locale: "id" | "en";
  mode: "offline" | "online";
  title: string;
  subtitle: string;
  score: number | null;
  scoreLabel: string | null;
  provenance: string;
  keyMetrics: Array<{ label: string; value: string }>;
  advice?: AiAdvice | null;
}): PresentSlide[] {
  const { locale, mode, title, subtitle, score, scoreLabel, provenance, keyMetrics, advice } = params;
  const slides: PresentSlide[] = [
    {
      title,
      subtitle,
      metrics: [
        {
          label: tx(locale, "Skor Peluang", "Opportunity Score"),
          value: score !== null ? `${score}/100` : "—",
          tone: score === null ? "default" : score >= 60 ? "success" : score >= 40 ? "warning" : "danger",
        },
        {
          label: tx(locale, "Status", "Status"),
          value: scoreLabel ?? tx(locale, "Tanpa sampel", "No sample"),
        },
        {
          label: tx(locale, "Mode", "Mode"),
          value: mode === "offline" ? "Offline" : "Online",
        },
      ],
      note: provenance,
    },
    {
      title: tx(locale, "Ringkasan Angka & Ekonomi", "Key Numbers & Economics"),
      subtitle: tx(locale, "Data deterministik terhitung", "Computed deterministic metrics"),
      metrics: keyMetrics.slice(0, 4),
    },
  ];

  if (advice) {
    slides.push({
      title: tx(locale, "Strategi & Risiko AI", "AI Strategy & Risks"),
      subtitle: tx(locale, "Disusun dari angka laporan", "Grounded in report numbers"),
      metrics: [
        { label: tx(locale, "Kelebihan", "Strengths"), value: String(advice.kelebihan.length), tone: "success" },
        { label: tx(locale, "Risiko", "Risks"), value: String(advice.risiko.length), tone: "warning" },
        { label: tx(locale, "Strategi", "Strategies"), value: String(advice.strategi.length) },
      ],
      bullets: [...advice.kelebihan.slice(0, 2), ...advice.strategi.slice(0, 2)],
    });

    if (advice.rencana30Hari && advice.rencana30Hari.length > 0) {
      slides.push({
        title: tx(locale, "Rencana Aksi 30 Hari", "30-Day Action Plan"),
        subtitle: tx(locale, "Tonggak eksekusi mingguan", "Weekly execution milestones"),
        metrics: advice.rencana30Hari.map((w) => ({
          label: w.minggu,
          value: w.fokus,
        })),
        bullets: advice.rencana30Hari.map((w) => `${w.minggu}: ${w.target}`),
      });
    }
  }

  return slides;
}

export function PresentModeButton({
  slides,
  className,
}: {
  slides: PresentSlide[];
  className?: string;
}) {
  const { locale } = useLocale();
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
      if (e.key === "ArrowRight") setIndex((i) => Math.min(slides.length - 1, i + 1));
      if (e.key === "ArrowLeft") setIndex((i) => Math.max(0, i - 1));
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, slides.length]);

  const slide = slides[Math.min(index, slides.length - 1)];

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setIndex(0);
          setOpen(true);
        }}
        className={cn(
          "mercury-btn-frosted inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-soft",
          className,
        )}
      >
        <Presentation className="h-3.5 w-3.5 text-accent-soft" aria-hidden="true" />
        <span>{tx(locale, "Presentasi", "Present")}</span>
      </button>

      {open &&
        slide &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={tx(locale, "Mode Presentasi", "Presentation Mode")}
            className="no-print fixed inset-0 z-[70] flex flex-col justify-between gap-6 overflow-y-auto bg-canvas/95 p-6 backdrop-blur-2xl sm:p-10"
          >
          <div className="mx-auto flex w-full max-w-[1040px] items-center justify-between">
            <span className="font-mono text-xs text-muted">
              {index + 1} / {slides.length}
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={tx(locale, "Keluar dari mode presentasi", "Exit presentation mode")}
              className="mercury-btn-frosted inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-soft"
            >
              <X className="h-4 w-4" aria-hidden="true" />
              <span>{tx(locale, "Tutup (Esc)", "Close (Esc)")}</span>
            </button>
          </div>

          <div className="mx-auto w-full max-w-[1040px] space-y-6">
            <div>
              {slide.subtitle && (
                <p className="text-xs font-medium uppercase tracking-[0.12em] text-accent-soft">
                  {slide.subtitle}
                </p>
              )}
              <h2 className="mt-2 text-3xl font-semibold tracking-tight text-strong sm:text-4xl">
                {slide.title}
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {slide.metrics.map((m) => (
                <div key={m.label} className="mercury-card rounded-2xl p-5">
                  <p className="text-xs text-muted">{m.label}</p>
                  <p
                    className={cn(
                      "mt-2 text-2xl font-semibold text-strong",
                      m.tone === "success" && "text-success",
                      m.tone === "warning" && "text-warning",
                      m.tone === "danger" && "text-danger",
                    )}
                  >
                    {m.value}
                  </p>
                </div>
              ))}
            </div>

            {slide.bullets && slide.bullets.length > 0 && (
              <ul className="space-y-2.5 rounded-2xl border border-line/12 bg-surface/80 p-6 text-sm text-body">
                {slide.bullets.map((b, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent-soft" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            )}

            {slide.note && <p className="text-xs text-muted">{slide.note}</p>}
          </div>

          <div className="mx-auto flex w-full max-w-[1040px] items-center justify-between">
            <button
              type="button"
              disabled={index === 0}
              onClick={() => setIndex((i) => Math.max(0, i - 1))}
              className="mercury-btn-frosted inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-xs font-medium disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              <span>{tx(locale, "Sebelumnya", "Previous")}</span>
            </button>
            <button
              type="button"
              disabled={index >= slides.length - 1}
              onClick={() => setIndex((i) => Math.min(slides.length - 1, i + 1))}
              className="mercury-btn-primary inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-xs font-medium disabled:opacity-40"
            >
              <span>{tx(locale, "Berikutnya", "Next")}</span>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          </div>,
          document.body,
        )}
    </>
  );
}

export { formatNumber, formatRupiah };
