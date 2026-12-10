"use client";

import {
  Calculator,
  CheckCircle2,
  Coffee,
  Move3d,
  Shirt,
  Sparkles,
  TrendingUp,
  UtensilsCrossed,
} from "lucide-react";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { PillTabs, type PillTab } from "@/components/ui/PillTabs";
import { cn } from "@/lib/client/format";
import type { BusinessCategory } from "@/lib/scoring/types";

const HeroRadiusDiorama = dynamic(
  () => import("@/components/three/HeroRadiusDiorama").then((mod) => mod.HeroRadiusDiorama),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[240px] w-full items-center justify-center text-xs text-muted sm:h-[280px]">
        Menyiapkan diorama 3D interaktif...
      </div>
    ),
  },
);

type ScenarioKey = "kafe" | "laundry" | "kuliner";

type ScenarioSpec = {
  key: ScenarioKey;
  category: BusinessCategory;
  radiusKm: 0.5 | 1 | 2;
  location: string;
  score: number;
  status: string;
  competitors: number;
  demandHighlight: string;
  bepMonths: string;
  profitMonthly: string;
  permitSummary: string;
  aiTip: string;
};

const SCENARIOS: Record<ScenarioKey, ScenarioSpec> = {
  kafe: {
    key: "kafe",
    category: "kafe",
    radiusKm: 1,
    location: "Dramaga, Bogor · Radius 1 km",
    score: 84,
    status: "Berpeluang",
    competitors: 6,
    demandHighlight: "Dekat 2 kampus & 4 klaster kos",
    bepMonths: "4,2 bln",
    profitMonthly: "Rp 6,4 jt/bln",
    permitSummary: "NIB OSS-RBA · Halal",
    aiTip: "Fokus menu kopi literan & Wi-Fi cepat untuk jam tugas sore.",
  },
  laundry: {
    key: "laundry",
    category: "laundry",
    radiusKm: 0.5,
    location: "Dago, Bandung · Radius 0,5 km",
    score: 79,
    status: "Berpeluang",
    competitors: 3,
    demandHighlight: "Permukiman padat & area mahasiswa",
    bepMonths: "3,6 bln",
    profitMonthly: "Rp 5,1 jt/bln",
    permitSummary: "NIB OSS-RBA · SPPL",
    aiTip: "Tawarkan paket antar-jemput 6 jam untuk pelanggan kos sekitar.",
  },
  kuliner: {
    key: "kuliner",
    category: "kuliner",
    radiusKm: 2,
    location: "Tebet, Jakarta · Radius 2 km",
    score: 68,
    status: "Berpeluang",
    competitors: 14,
    demandHighlight: "Perkantoran & stasiun transit",
    bepMonths: "5,4 bln",
    profitMonthly: "Rp 8,8 jt/bln",
    permitSummary: "NIB · PIRT · Halal",
    aiTip: "Paket makan siang cepat saji di bawah Rp 25 rb menang di jam 12–13.",
  },
};

const SCENARIO_TABS: ReadonlyArray<PillTab<ScenarioKey>> = [
  { key: "kafe", label: "Kafe · 1 km", icon: Coffee },
  { key: "laundry", label: "Laundry · 0,5 km", icon: Shirt },
  { key: "kuliner", label: "Kuliner · 2 km", icon: UtensilsCrossed },
];

const SCENARIO_ORDER: readonly ScenarioKey[] = ["kafe", "laundry", "kuliner"];

export function HeroBusinessStage3D() {
  const [activeKey, setActiveKey] = useState<ScenarioKey>("kafe");
  const [dir, setDir] = useState<"next" | "prev">("next");
  const stageRef = useRef<HTMLDivElement | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const sheenRef = useRef<HTMLDivElement | null>(null);

  const scenario = SCENARIOS[activeKey];

  function handleSelectScenario(next: ScenarioKey) {
    if (next === activeKey) return;
    setDir(SCENARIO_ORDER.indexOf(next) >= SCENARIO_ORDER.indexOf(activeKey) ? "next" : "prev");
    setActiveKey(next);
  }

  useEffect(() => {
    const stage = stageRef.current;
    const card = cardRef.current;
    const sheen = sheenRef.current;
    if (!stage || !card) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (reducedMotion || !finePointer) return;

    let targetRx = 0;
    let targetRy = 0;
    let currentRx = 0;
    let currentRy = 0;
    let targetMx = 50;
    let targetMy = 35;
    let currentMx = 50;
    let currentMy = 35;
    let rafId: number | null = null;

    const animate = () => {
      currentRx += (targetRx - currentRx) * 0.1;
      currentRy += (targetRy - currentRy) * 0.1;
      currentMx += (targetMx - currentMx) * 0.12;
      currentMy += (targetMy - currentMy) * 0.12;

      card.style.transform = `rotateX(${currentRx.toFixed(2)}deg) rotateY(${currentRy.toFixed(2)}deg)`;
      if (sheen) {
        sheen.style.background = `radial-gradient(520px circle at ${currentMx.toFixed(1)}% ${currentMy.toFixed(1)}%, rgba(156, 180, 232, 0.2), transparent 62%)`;
      }

      const settled =
        Math.abs(targetRx - currentRx) < 0.02 &&
        Math.abs(targetRy - currentRy) < 0.02 &&
        Math.abs(targetMx - currentMx) < 0.1 &&
        Math.abs(targetMy - currentMy) < 0.1;

      if (!settled) {
        rafId = window.requestAnimationFrame(animate);
      } else {
        rafId = null;
      }
    };

    const kick = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(animate);
      }
    };

    const handleMove = (event: PointerEvent) => {
      const rect = stage.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = (event.clientX - rect.left) / rect.width;
      const ny = (event.clientY - rect.top) / rect.height;
      targetRy = (nx - 0.5) * 11;
      targetRx = (0.5 - ny) * 8;
      targetMx = nx * 100;
      targetMy = ny * 100;
      kick();
    };

    const handleLeave = () => {
      targetRx = 0;
      targetRy = 0;
      targetMx = 50;
      targetMy = 35;
      kick();
    };

    stage.addEventListener("pointermove", handleMove);
    stage.addEventListener("pointerleave", handleLeave);

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      stage.removeEventListener("pointermove", handleMove);
      stage.removeEventListener("pointerleave", handleLeave);
    };
  }, []);

  const ringOffset = 188.5 * (1 - scenario.score / 100);

  return (
    <div className="relative z-10 mx-auto mt-6 w-full max-w-5xl">
      <div className="mb-4 flex flex-col items-center justify-between gap-3 sm:flex-row">
        <PillTabs
          tabs={SCENARIO_TABS}
          active={activeKey}
          onChange={handleSelectScenario}
          label="Pratinjau skenario bisnis 3D"
        />
        <span className="inline-flex items-center gap-1.5 rounded-full border border-line/12 bg-surface/75 px-3 py-1.5 text-xs text-muted backdrop-blur-md">
          <Move3d className="h-3.5 w-3.5 text-accent-soft" aria-hidden="true" />
          <span>Geser kursor atau putar peta 3D</span>
        </span>
      </div>

      <div ref={stageRef} className="relative mx-auto [perspective:1200px]">
        <div
          ref={cardRef}
          className="mercury-card relative rounded-3xl border border-line/14 bg-surface/85 p-4 shadow-[0_28px_80px_rgba(0,0,0,0.35)] backdrop-blur-xl will-change-transform [transform-style:preserve-3d] sm:p-6"
        >
          <div
            ref={sheenRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-3xl transition-opacity duration-300"
            style={{
              background:
                "radial-gradient(520px circle at 50% 35%, rgba(156, 180, 232, 0.14), transparent 62%)",
            }}
          />

          <div className="relative grid grid-cols-1 items-center gap-5 lg:grid-cols-12 [transform-style:preserve-3d]">
            <div className="relative lg:col-span-7 [transform:translateZ(26px)]">
              <div className="relative overflow-hidden rounded-2xl border border-line/12 bg-gradient-to-b from-surface-2 via-surface to-raised/80 p-3">
                <div className="mb-1 flex items-center justify-between gap-2 px-1">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-strong">
                    <span className="h-2 w-2 rounded-full bg-success" />
                    <span>{scenario.location}</span>
                  </span>
                  <span className="rounded-full bg-accent/20 px-2.5 py-0.5 font-mono text-[11px] tabular-nums text-accent-soft">
                    {scenario.competitors} kompetitor OSM
                  </span>
                </div>

                <HeroRadiusDiorama
                  category={scenario.category}
                  radiusKm={scenario.radiusKm}
                  embedded
                />
              </div>
            </div>

            <div
              key={scenario.key}
              className={cn(
                "space-y-3.5 text-left lg:col-span-5 [transform-style:preserve-3d]",
                dir === "next" ? "animate-tab-next" : "animate-tab-prev",
              )}
            >
              <div className="rounded-2xl border border-line/14 bg-raised/90 p-4 shadow-[0_14px_30px_rgba(0,0,0,0.2)] [transform:translateZ(42px)]">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-muted">
                      Skor Peluang Lokasi
                    </p>
                    <p className="mt-1 text-2xl font-medium tabular-nums text-strong">
                      {scenario.score}
                      <span className="text-sm font-normal text-muted">/100</span>
                    </p>
                    <span className="mt-1 inline-flex items-center gap-1 rounded-full border border-success/30 bg-success-strong/20 px-2 py-0.5 text-[11px] font-medium text-success">
                      <TrendingUp className="h-3 w-3" aria-hidden="true" />
                      {scenario.status}
                    </span>
                  </div>

                  <svg
                    viewBox="0 0 72 72"
                    className="h-16 w-16 shrink-0 -rotate-90"
                    aria-hidden="true"
                  >
                    <circle
                      cx="36"
                      cy="36"
                      r="30"
                      fill="none"
                      stroke="color-mix(in oklab, var(--line) 12%, transparent)"
                      strokeWidth="6"
                    />
                    <circle
                      cx="36"
                      cy="36"
                      r="30"
                      fill="none"
                      stroke="var(--accent)"
                      strokeWidth="6"
                      strokeLinecap="round"
                      strokeDasharray="188.5"
                      strokeDashoffset={ringOffset}
                      className="transition-[stroke-dashoffset] duration-500 ease-out"
                    />
                  </svg>
                </div>
                <p className="mt-2.5 text-xs text-muted">{scenario.demandHighlight}</p>
              </div>

              <div className="grid grid-cols-2 gap-3 [transform:translateZ(34px)]">
                <div className="rounded-2xl border border-line/12 bg-raised/90 p-3.5 shadow-[0_10px_22px_rgba(0,0,0,0.16)]">
                  <div className="flex items-center gap-1.5 text-[11px] text-muted">
                    <Calculator className="h-3.5 w-3.5 text-accent-soft" aria-hidden="true" />
                    <span>Estimasi BEP</span>
                  </div>
                  <p className="mt-1 text-lg font-medium tabular-nums text-strong">
                    {scenario.bepMonths}
                  </p>
                  <p className="text-[11px] text-success tabular-nums">{scenario.profitMonthly}</p>
                </div>

                <div className="rounded-2xl border border-line/12 bg-raised/90 p-3.5 shadow-[0_10px_22px_rgba(0,0,0,0.16)]">
                  <div className="flex items-center gap-1.5 text-[11px] text-muted">
                    <CheckCircle2 className="h-3.5 w-3.5 text-success" aria-hidden="true" />
                    <span>Checklist Izin</span>
                  </div>
                  <p className="mt-1 text-xs font-medium leading-snug text-strong">
                    {scenario.permitSummary}
                  </p>
                  <p className="mt-1 text-[11px] text-muted">Sumber resmi OSS-RBA</p>
                </div>
              </div>

              <div className="rounded-2xl border border-accent/25 bg-accent/14 p-3.5 shadow-[0_12px_24px_rgba(0,0,0,0.16)] [transform:translateZ(48px)]">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-accent-soft">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Ringkasan AI Business Advisor</span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-body">{scenario.aiTip}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
