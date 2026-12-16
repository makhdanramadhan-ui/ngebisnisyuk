"use client";

import { Bot, CheckCircle2, Circle, FileText, MapPin, TrendingUp } from "lucide-react";
import { tx, useLocale } from "@/lib/client/locale";

const COMPETITORS = [
  [38, 30],
  [61, 26],
  [70, 58],
  [29, 64],
  [47, 76],
  [78, 38],
] as const;

const DEMAND_POINTS = [
  [44, 40],
  [56, 47],
  [35, 48],
  [64, 70],
  [52, 22],
  [24, 36],
  [74, 72],
  [58, 62],
] as const;

const RADIUS_RINGS = [
  { size: "22%", label: "0,5 km" },
  { size: "44%", label: "1 km" },
  { size: "80%", label: "2 km" },
] as const;

const MONTHLY_CASHFLOW = [18, 26, 31, 38, 44, 49, 57, 63, 70, 76, 84, 92];

const PERMITS = [
  { name: "NIB (OSS-RBA)", done: true },
  { name: "Sertifikat Halal", done: true },
  { name: "PB-UMKU Pangan", done: false },
] as const;

const SCORE = 82;

const CARD = "rounded-2xl border border-line/10 bg-surface p-4 sm:p-5";

export function LaptopScreenDashboard() {
  const { locale } = useLocale();

  return (
    <div className="flex h-full w-full flex-col bg-canvas text-body">
      <header className="flex h-14 shrink-0 items-center justify-between gap-4 border-b border-line/10 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <span className="h-7 w-7 shrink-0 rounded-full bg-[conic-gradient(from_200deg,var(--accent),var(--accent-soft),var(--accent))]" />
          <span className="text-sm font-medium text-strong">Ngebisnisyuk!</span>
          <span className="hidden truncate text-sm text-muted sm:inline">
            / {tx(locale, "Laporan", "Reports")} / Kedai Kopi · Bogor Tengah
          </span>
        </div>
        <span className="rounded-full border border-line/15 bg-raised px-3 py-1 text-xs text-strong">
          Radius 1 km
        </span>
      </header>

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 p-4 sm:p-6 lg:grid-cols-[1.35fr_1fr]">
        <section className="relative min-h-[220px] overflow-hidden rounded-2xl border border-line/10 bg-surface-2">
          <div className="absolute inset-0 bg-[linear-gradient(color-mix(in_oklab,var(--line)_9%,transparent)_1px,transparent_1px),linear-gradient(90deg,color-mix(in_oklab,var(--line)_9%,transparent)_1px,transparent_1px)] bg-[size:44px_44px]" />
          <div className="absolute inset-0 bg-[linear-gradient(28deg,transparent_46%,color-mix(in_oklab,var(--accent-soft)_24%,transparent)_46.5%,color-mix(in_oklab,var(--accent-soft)_24%,transparent)_47.5%,transparent_48%),linear-gradient(-62deg,transparent_58%,color-mix(in_oklab,var(--accent-soft)_20%,transparent)_58.5%,color-mix(in_oklab,var(--accent-soft)_20%,transparent)_59.5%,transparent_60%)]" />

          {RADIUS_RINGS.map((ring) => (
            <div
              key={ring.label}
              className="absolute left-1/2 top-1/2 aspect-square -translate-x-1/2 -translate-y-1/2 rounded-full border border-accent-soft/40 bg-accent/5"
              style={{ width: ring.size }}
            >
              <span className="absolute left-1/2 top-0 -translate-x-1/2 -translate-y-1/2 rounded-full bg-surface-2 px-1.5 text-[10px] text-accent-soft">
                {ring.label}
              </span>
            </div>
          ))}

          {DEMAND_POINTS.map(([x, y]) => (
            <span
              key={`d-${x}-${y}`}
              className="absolute h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-success/80 shadow-[0_0_10px_var(--success)]"
              style={{ left: `${x}%`, top: `${y}%` }}
            />
          ))}
          {COMPETITORS.map(([x, y]) => (
            <span
              key={`c-${x}-${y}`}
              className="absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/70 bg-danger"
              style={{ left: `${x}%`, top: `${y}%` }}
            />
          ))}

          <MapPin
            className="absolute left-1/2 top-1/2 h-8 w-8 -translate-x-1/2 -translate-y-full fill-accent text-white drop-shadow-[0_6px_12px_rgba(0,0,0,0.5)]"
            strokeWidth={1.5}
          />

          <div className="absolute inset-x-3 bottom-3 flex flex-wrap gap-x-4 gap-y-1 rounded-xl bg-black/40 px-3 py-2 text-[11px] text-white/85 backdrop-blur-md">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-danger" />
              {tx(locale, "6 kompetitor", "6 competitors")}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-success" />
              {tx(locale, "8 sumber pelanggan", "8 demand sources")}
            </span>
          </div>
        </section>

        <div className="grid min-h-0 grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-1 lg:grid-rows-[auto_auto_1fr]">
          <section className={`${CARD} flex items-center gap-4`}>
            <div
              className="grid h-20 w-20 shrink-0 place-items-center rounded-full"
              style={{
                background: `conic-gradient(var(--success) ${SCORE * 3.6}deg, color-mix(in srgb, var(--line) 15%, transparent) 0deg)`,
              }}
            >
              <div className="grid h-[64px] w-[64px] place-items-center rounded-full bg-surface">
                <span className="text-2xl font-medium text-strong">{SCORE}</span>
              </div>
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.06em] text-muted">
                {tx(locale, "Skor Peluang", "Opportunity Score")}
              </p>
              <p className="mt-1 text-lg font-medium text-strong">Kedai Kopi</p>
              <span className="mt-1.5 inline-flex rounded-full bg-success/15 px-2.5 py-0.5 text-xs text-success">
                {tx(locale, "Peluang tinggi", "High opportunity")}
              </span>
            </div>
          </section>

          <section className={CARD}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-[0.06em] text-muted">
                  {tx(locale, "Balik Modal", "Payback")}
                </p>
                <p className="mt-1 text-2xl font-medium text-strong">
                  ± {tx(locale, "14 bulan", "14 months")}
                </p>
              </div>
              <span className="inline-flex items-center gap-1 text-xs text-success">
                <TrendingUp className="h-3.5 w-3.5" />
                {tx(locale, "Rp 6,8 jt/bln", "Rp 6.8M/mo")}
              </span>
            </div>
            <div className="mt-4 flex h-14 items-end gap-1.5">
              {MONTHLY_CASHFLOW.map((value, month) => (
                <span
                  key={month}
                  className="flex-1 rounded-t-sm bg-accent/70"
                  style={{ height: `${value}%` }}
                />
              ))}
            </div>
          </section>

          <section
            className={`${CARD} hidden sm:col-span-2 sm:grid sm:grid-cols-2 sm:grid-rows-[auto_1fr] sm:gap-4 lg:col-span-1`}
          >
            <div>
              <p className="flex items-center gap-1.5 text-xs uppercase tracking-[0.06em] text-muted">
                <Bot className="h-3.5 w-3.5 text-accent-soft" />
                AI Advisor
              </p>
              <p className="mt-2 text-sm leading-relaxed text-body">
                {tx(
                  locale,
                  "Dekat kampus dan perkantoran. Buka pukul 07.00 dan tawarkan paket sarapan untuk mengungguli 6 kompetitor terdekat.",
                  "Close to campus and offices. Open at 07:00 and offer breakfast bundles to beat the 6 nearest competitors.",
                )}
              </p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.06em] text-muted">
                {tx(locale, "Checklist Izin", "Permit Checklist")}
              </p>
              <ul className="mt-2 space-y-2 text-sm">
                {PERMITS.map((permit) => (
                  <li key={permit.name} className="flex items-center gap-2">
                    {permit.done ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />
                    ) : (
                      <Circle className="h-4 w-4 shrink-0 text-faint" />
                    )}
                    <span className={permit.done ? "text-body" : "text-muted"}>{permit.name}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="col-span-2 flex items-end">
              <div className="flex w-full items-center justify-between gap-3 rounded-xl border border-line/10 bg-raised px-4 py-3">
                <span className="flex items-center gap-2 text-sm text-strong">
                  <FileText className="h-4 w-4 text-accent-soft" />
                  {tx(locale, "Laporan rencana bisnis siap", "Business plan report ready")}
                </span>
                <span className="rounded-full bg-accent px-3 py-1 text-xs font-medium text-white">
                  {tx(locale, "Unduh PDF", "Download PDF")}
                </span>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
