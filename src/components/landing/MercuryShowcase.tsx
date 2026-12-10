"use client";

import { ArrowRight, Check, Move3d, Sparkles } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/client/format";

const OrbitalRadar3D = dynamic(
  () => import("@/components/three/OrbitalRadar3D").then((mod) => mod.OrbitalRadar3D),
  {
    ssr: false,
    loading: () => <div className="h-[340px] w-full sm:h-[380px]" />,
  },
);

type ShowcaseKey = "lokasi" | "skor" | "bep" | "advisor";

type ShowcaseItem = {
  key: ShowcaseKey;
  title: string;
  description: string;
};

const SHOWCASE_ITEMS: readonly ShowcaseItem[] = [
  {
    key: "lokasi",
    title: "Pemetaan lokasi & kompetitor",
    description:
      "Pindai kepadatan usaha sejenis dan 6 sumber permintaan sekitar—kampus, sekolah, kantor, permukiman, faskes, dan transportasi—dalam radius 0,5 hingga 2 km.",
  },
  {
    key: "skor",
    title: "Skor peluang & ranking 32 usaha",
    description:
      "Bandingkan skor peluang 0–100 secara deterministik untuk 32 kategori usaha offline dan 20 niche marketplace tanpa angka tebakan.",
  },
  {
    key: "bep",
    title: "Simulasi modal & balik modal",
    description:
      "Hitung margin bersih per unit, titik impas bulanan, dan estimasi waktu balik modal dari harga jual, HPP, serta biaya operasional Anda sendiri.",
  },
  {
    key: "advisor",
    title: "AI Business Advisor & izin resmi",
    description:
      "Ubah hasil hitungan menjadi strategi diferensiasi yang konkret, lengkap dengan checklist legalitas NIB OSS-RBA, Halal, dan PIRT.",
  },
];

const SCORE_ROWS = [
  { name: "Kafe / Kopi", comps: "6 kompetitor", score: "84", tone: "text-success" },
  { name: "Laundry Kiloan", comps: "3 kompetitor", score: "79", tone: "text-success" },
  { name: "Fotokopi / ATK", comps: "4 kompetitor", score: "76", tone: "text-success" },
  { name: "Kuliner Harian", comps: "14 kompetitor", score: "68", tone: "text-accent-soft" },
  { name: "Minimarket", comps: "9 kompetitor", score: "61", tone: "text-warning" },
];

const PERMIT_ROWS = [
  { label: "Nomor Induk Berusaha (NIB)", meta: "OSS-RBA · Wajib", done: true },
  { label: "Sertifikat Halal Self-Declare", meta: "BPJPH · Wajib", done: true },
  { label: "SPPL Pengelolaan Lingkungan", meta: "Terintegrasi NIB", done: true },
  { label: "PIRT / Laik Higiene Sanitasi", meta: "Dinas Kesehatan", done: false },
];

export function MercuryShowcase({ isAuthenticated }: { isAuthenticated: boolean }) {
  const [active, setActive] = useState<ShowcaseKey>("lokasi");
  const [dir, setDir] = useState<"next" | "prev">("next");
  const stageRef = useRef<HTMLDivElement | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);
  const sheenRef = useRef<HTMLDivElement | null>(null);

  function selectTab(next: ShowcaseKey) {
    if (next === active) return;
    const prevIdx = SHOWCASE_ITEMS.findIndex((item) => item.key === active);
    const nextIdx = SHOWCASE_ITEMS.findIndex((item) => item.key === next);
    setDir(nextIdx >= prevIdx ? "next" : "prev");
    setActive(next);
  }

  useEffect(() => {
    const stage = stageRef.current;
    const frame = frameRef.current;
    const sheen = sheenRef.current;
    if (!stage || !frame) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (reduced || !fine) return;

    let trx = 0;
    let tryY = 0;
    let crx = 0;
    let cry = 0;
    let tmx = 50;
    let tmy = 35;
    let cmx = 50;
    let cmy = 35;
    let raf: number | null = null;

    const step = () => {
      crx += (trx - crx) * 0.09;
      cry += (tryY - cry) * 0.09;
      cmx += (tmx - cmx) * 0.1;
      cmy += (tmy - cmy) * 0.1;

      frame.style.transform = `rotateX(${crx.toFixed(2)}deg) rotateY(${cry.toFixed(2)}deg)`;
      if (sheen) {
        sheen.style.background = `radial-gradient(480px circle at ${cmx.toFixed(1)}% ${cmy.toFixed(1)}%, rgba(156, 180, 232, 0.14), transparent 60%)`;
      }

      const settled =
        Math.abs(trx - crx) < 0.02 &&
        Math.abs(tryY - cry) < 0.02 &&
        Math.abs(tmx - cmx) < 0.1 &&
        Math.abs(tmy - cmy) < 0.1;

      if (!settled) raf = window.requestAnimationFrame(step);
      else raf = null;
    };

    const kick = () => {
      if (raf === null) raf = window.requestAnimationFrame(step);
    };

    const onMove = (e: PointerEvent) => {
      const rect = stage.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = (e.clientX - rect.left) / rect.width;
      const ny = (e.clientY - rect.top) / rect.height;
      tryY = (nx - 0.5) * 8;
      trx = (0.5 - ny) * 6;
      tmx = nx * 100;
      tmy = ny * 100;
      kick();
    };

    const onLeave = () => {
      trx = 0;
      tryY = 0;
      tmx = 50;
      tmy = 35;
      kick();
    };

    stage.addEventListener("pointermove", onMove);
    stage.addEventListener("pointerleave", onLeave);
    return () => {
      if (raf !== null) window.cancelAnimationFrame(raf);
      stage.removeEventListener("pointermove", onMove);
      stage.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <section className="py-16 lg:py-24">
      <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-14">
        <div className="lg:col-span-5">
          <h2 className="text-3xl font-medium leading-[1.14] tracking-[-0.02em] text-strong sm:text-4xl">
            Semua yang Anda butuh untuk mulai usaha. Dalam satu tempat.
          </h2>

          <div className="mt-8 border-t border-line/14">
            {SHOWCASE_ITEMS.map((item) => {
              const isOpen = active === item.key;
              return (
                <div key={item.key} className="border-b border-line/10">
                  <button
                    type="button"
                    onClick={() => selectTab(item.key)}
                    aria-expanded={isOpen}
                    className="group flex w-full items-center gap-3 py-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-accent-soft"
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        "h-2 w-2 shrink-0 rounded-full transition-all duration-300",
                        isOpen
                          ? "scale-100 bg-accent-soft shadow-[0_0_10px_var(--accent)]"
                          : "scale-0 bg-muted",
                      )}
                    />
                    <span
                      className={cn(
                        "text-base font-medium transition-colors duration-200",
                        isOpen ? "text-strong" : "text-muted group-hover:text-strong",
                      )}
                    >
                      {item.title}
                    </span>
                  </button>

                  <div
                    className={cn(
                      "grid transition-[grid-template-rows] duration-300 ease-out",
                      isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
                    )}
                  >
                    <div className="overflow-hidden">
                      <p className="pb-5 pl-5 text-sm leading-relaxed text-muted">
                        {item.description}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <Link
            href={isAuthenticated ? "/dashboard" : "/daftar"}
            className="mt-6 inline-flex items-center gap-1.5 border-b border-line/30 pb-1 text-sm font-medium text-strong transition-colors hover:border-accent-soft hover:text-accent-soft"
          >
            <span>{isAuthenticated ? "Buka Dashboard" : "Coba Analisis Gratis"}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div ref={stageRef} className="lg:col-span-7 [perspective:1400px]">
          <div
            ref={frameRef}
            className="mercury-card relative min-h-[420px] overflow-hidden rounded-3xl border border-line/12 bg-gradient-to-br from-surface-2 via-surface to-canvas p-5 shadow-[0_24px_70px_rgba(0,0,0,0.32)] will-change-transform [transform-style:preserve-3d] sm:min-h-[460px] sm:p-7"
          >
            <div
              ref={sheenRef}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-3xl"
              style={{
                background:
                  "radial-gradient(480px circle at 50% 35%, rgba(156, 180, 232, 0.1), transparent 60%)",
              }}
            />

            <div
              key={active}
              className={cn(
                "relative flex h-full min-h-[372px] flex-col justify-between sm:min-h-[404px]",
                dir === "next" ? "animate-tab-next" : "animate-tab-prev",
              )}
            >
              {active === "lokasi" && (
                <div className="relative flex flex-1 flex-col justify-between">
                  <div className="flex items-center justify-between text-xs text-muted">
                    <span className="font-medium text-strong">Radar Spasial · Radius 1 km</span>
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-line/12 bg-raised/80 px-2.5 py-1 text-[11px]">
                      <Move3d className="h-3.5 w-3.5 text-accent-soft" aria-hidden="true" />
                      Putar 3D
                    </span>
                  </div>

                  <OrbitalRadar3D className="mx-auto h-[290px] w-full cursor-grab touch-none active:cursor-grabbing sm:h-[330px]" />

                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line/12 bg-surface/85 px-4 py-3 text-xs backdrop-blur-md">
                    <div>
                      <p className="font-medium text-strong">Dramaga, Bogor</p>
                      <p className="text-muted">2 kampus · 4 klaster kos · 6 kompetitor OSM</p>
                    </div>
                    <span className="rounded-full border border-success/30 bg-success-strong/20 px-3 py-1 font-mono text-xs font-medium tabular-nums text-success">
                      Skor 84 · Berpeluang
                    </span>
                  </div>
                </div>
              )}

              {active === "skor" && (
                <div className="my-auto w-full rounded-2xl border border-line/12 bg-surface/90 p-5 shadow-lg">
                  <div className="flex items-center justify-between border-b border-line/10 pb-3">
                    <span className="text-sm font-medium text-strong">Peringkat Peluang Usaha</span>
                    <span className="font-mono text-xs text-muted">Radius 1 km</span>
                  </div>
                  <div className="animate-stagger mt-2 divide-y divide-line/8">
                    {SCORE_ROWS.map((row) => (
                      <div
                        key={row.name}
                        className="flex items-center justify-between py-3 text-sm transition-colors hover:bg-line/4"
                      >
                        <div>
                          <p className="font-medium text-strong">{row.name}</p>
                          <p className="text-xs text-muted">{row.comps}</p>
                        </div>
                        <span
                          className={cn("font-mono text-base font-medium tabular-nums", row.tone)}
                        >
                          {row.score}
                          <span className="text-xs text-muted">/100</span>
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t border-line/10 pt-3 text-xs text-muted">
                    <span>Rumus deterministik D/(S+1)</span>
                    <span className="text-accent-soft">32 kategori offline</span>
                  </div>
                </div>
              )}

              {active === "bep" && (
                <div className="my-auto space-y-4">
                  <div className="rounded-2xl border border-line/12 bg-surface/90 p-5 shadow-lg">
                    <div className="flex items-baseline justify-between">
                      <div>
                        <p className="text-xs text-muted">Estimasi Balik Modal (BEP)</p>
                        <p className="mt-1 text-3xl font-medium tabular-nums text-strong">
                          4,2 bulan
                        </p>
                      </div>
                      <span className="rounded-full border border-success/30 bg-success-strong/20 px-2.5 py-0.5 text-xs font-medium text-success">
                        Untung
                      </span>
                    </div>

                    <svg
                      viewBox="0 0 320 110"
                      className="mt-4 h-28 w-full overflow-visible"
                      aria-hidden="true"
                    >
                      <defs>
                        <linearGradient id="bepFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.28" />
                          <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
                        </linearGradient>
                      </defs>
                      <path
                        d="M 0 95 C 65 88, 120 72, 180 50 C 235 30, 280 18, 320 10 L 320 110 L 0 110 Z"
                        fill="url(#bepFill)"
                      />
                      <path
                        d="M 0 95 C 65 88, 120 72, 180 50 C 235 30, 280 18, 320 10"
                        fill="none"
                        stroke="var(--accent)"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                      />
                      <circle cx="195" cy="44" r="5" fill="var(--accent-soft)" />
                    </svg>

                    <div className="mt-3 grid grid-cols-3 gap-2 border-t border-line/10 pt-3 text-xs tabular-nums">
                      <div>
                        <p className="text-muted">Omzet / bln</p>
                        <p className="mt-0.5 font-medium text-strong">Rp 15,6 jt</p>
                      </div>
                      <div>
                        <p className="text-muted">Laba bersih</p>
                        <p className="mt-0.5 font-medium text-success">Rp 6,4 jt</p>
                      </div>
                      <div>
                        <p className="text-muted">Titik impas</p>
                        <p className="mt-0.5 font-medium text-strong">210 unit</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {active === "advisor" && (
                <div className="my-auto space-y-3.5">
                  <div className="rounded-2xl border border-accent/25 bg-accent/12 p-4">
                    <div className="flex items-center gap-2 text-xs font-medium text-accent-soft">
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Strategi AI Business Advisor</span>
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-body">
                      Dengan skor 84 dan 6 kompetitor di sekitar kampus, diferensiasi lewat menu
                      kopi literan &amp; paket kerja sore mempercepat balik modal di bawah 5 bulan.
                    </p>
                  </div>

                  <div className="rounded-2xl border border-line/12 bg-surface/90 p-4">
                    <p className="text-xs font-medium text-muted">Checklist Legalitas Pra-Buka</p>
                    <ul className="animate-stagger mt-3 space-y-2.5">
                      {PERMIT_ROWS.map((row) => (
                        <li key={row.label} className="flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2.5">
                            <span
                              className={cn(
                                "flex h-5 w-5 items-center justify-center rounded-md border",
                                row.done
                                  ? "border-success/40 bg-success-strong/20 text-success"
                                  : "border-line/15 bg-raised text-muted",
                              )}
                            >
                              {row.done && <Check className="h-3 w-3" aria-hidden="true" />}
                            </span>
                            <span className="font-medium text-strong">{row.label}</span>
                          </div>
                          <span className="text-[11px] text-muted">{row.meta}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
