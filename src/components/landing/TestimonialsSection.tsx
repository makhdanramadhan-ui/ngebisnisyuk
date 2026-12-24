"use client";

import { Quote, Sparkles, Star } from "lucide-react";
import { tx, useLocale } from "@/lib/client/locale";
import { LANDING_TESTIMONIALS, pickText } from "@/lib/landing/testimonials";

function StarRow({ count = 5, compact = false }: { count?: number; compact?: boolean }) {
  return (
    <span
      className="inline-flex items-center gap-0.5 text-success"
      aria-label={`${count} dari 5 bintang`}
    >
      {Array.from({ length: count }).map((_, idx) => (
        <Star
          key={idx}
          className={compact ? "h-3 w-3 fill-current" : "h-3.5 w-3.5 fill-current"}
          aria-hidden="true"
        />
      ))}
    </span>
  );
}

export function TestimonialsSection() {
  const { locale } = useLocale();

  const foundersHero = LANDING_TESTIMONIALS["founders-hero"];
  const founderAkhdan = LANDING_TESTIMONIALS["founder-akhdan"];
  const parfum = LANDING_TESTIMONIALS.parfum;
  const tokenAi = LANDING_TESTIMONIALS["token-ai"];
  const tiramisu = LANDING_TESTIMONIALS.tiramisu;

  return (
    <section id="testimoni" className="scroll-mt-24 pt-4">
      <div className="relative overflow-hidden rounded-3xl border border-line/12 bg-surface p-6 shadow-(--shadow-card) sm:p-10">
        {/* Restrained ambient glows matching Mercury Dark-Blue palette */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div
            className="absolute -left-32 -top-40 h-[420px] w-[420px] rounded-full opacity-20 blur-[100px] dark:opacity-25"
            style={{
              background: "radial-gradient(circle, var(--chart-1) 0%, transparent 70%)",
            }}
          />
          <div
            className="absolute -bottom-40 -right-28 h-[420px] w-[420px] rounded-full opacity-15 blur-[100px] dark:opacity-20"
            style={{
              background: "radial-gradient(circle, var(--chart-2) 0%, transparent 70%)",
            }}
          />
          <div
            className="absolute left-1/3 top-1/4 h-[300px] w-[300px] rounded-full opacity-10 blur-[90px]"
            style={{
              background: "radial-gradient(circle, var(--chart-3) 0%, transparent 70%)",
            }}
          />
        </div>

        {/* Section Header */}
        <div className="relative z-10 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-semibold tracking-[-0.02em] text-strong sm:text-4xl">
              {tx(locale, "Apa kata mereka", "What they say")}
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-muted sm:text-[15px]">
              {tx(
                locale,
                "Cerita dari para founder dan pelaku usaha yang merancang langkah bisnisnya dengan data sebelum memulai.",
                "Stories from our founders and early entrepreneurs who plan their business with real data before launching.",
              )}
            </p>
          </div>

          <div className="inline-flex w-fit items-center gap-2 rounded-full border border-line/14 bg-surface-2/90 px-4 py-2 text-xs font-medium text-body backdrop-blur-md">
            <Star className="h-3.5 w-3.5 fill-success text-success" aria-hidden="true" />
            <span className="font-semibold text-success tabular-nums">5,0 / 5</span>
            <span className="text-line/30" aria-hidden="true">
              ·
            </span>
            <span className="text-muted">
              {tx(locale, "Founder & pelaku usaha awal", "Founders & early entrepreneurs")}
            </span>
          </div>
        </div>

        {/* Asymmetric 3-Column Bento Grid tailored to the 5 testimonial contributors + 2 highlight cards */}
        <div className="relative z-10 mt-8 grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Column 1 (Left): Parfum (Tall) + Metric Card */}
          <div className="flex flex-col gap-4 lg:col-span-3">
            {/* Slot 3: Usaha Parfum */}
            <article className="flex flex-1 flex-col justify-between rounded-[22px] border border-line/12 bg-surface-2/90 p-5 transition-colors hover:border-line/20">
              <div>
                <StarRow count={parfum.rating} />
                {parfum.headline && (
                  <h3 className="mt-3 text-base font-semibold leading-snug text-strong">
                    {pickText(parfum.headline, locale)}
                  </h3>
                )}
                <p className="mt-2.5 text-[13px] leading-relaxed text-body">
                  &ldquo;{pickText(parfum.quote, locale)}&rdquo;
                </p>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {parfum.tags.map((tag, i) => (
                    <span
                      key={tag.id}
                      className={
                        i === 0
                          ? "rounded-full border border-accent/35 bg-raised px-2.5 py-0.5 text-[11px] font-medium text-accent-soft"
                          : "rounded-full border border-success/30 bg-raised px-2.5 py-0.5 text-[11px] font-medium text-success"
                      }
                    >
                      {pickText(tag, locale)}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-5 flex items-center gap-2.5 border-t border-line/10 pt-4">
                <span
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold"
                  style={{ backgroundColor: parfum.avatarBg, color: parfum.avatarText }}
                  aria-hidden="true"
                >
                  {parfum.initials}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-semibold text-strong">{parfum.name}</p>
                  <p className="truncate text-[11px] text-muted">{pickText(parfum.role, locale)}</p>
                </div>
              </div>
            </article>

            {/* Accent Metric Card */}
            <div className="rounded-[22px] border border-line/12 bg-surface-2/90 p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-strong">
                  {tx(locale, "Keputusan Berbasis Data", "Data-Backed Decisions")}
                </span>
                <span className="rounded-full border border-success/30 bg-success/12 px-2.5 py-0.5 font-mono text-[11px] font-bold text-success tabular-nums">
                  100%
                </span>
              </div>
              <div className="relative mt-3 h-2 w-full rounded-full bg-raised">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: "92%",
                    background: "linear-gradient(90deg, var(--chart-1), var(--chart-2))",
                  }}
                />
                <span
                  aria-hidden="true"
                  className="absolute -top-0.5 h-3 w-[2px] rounded-full bg-strong"
                  style={{ left: "92%" }}
                />
              </div>
              <p className="mt-2.5 text-xs leading-relaxed text-muted">
                {tx(
                  locale,
                  "Rumus skor lokasi, margin bersih, dan BEP transparan tanpa angka karangan.",
                  "Transparent location scoring, net margin, and BEP formulas without guesswork.",
                )}
              </p>
            </div>
          </div>

          {/* Column 2 (Center - Wider): Founders Hero + Tiramisu Cake Wide */}
          <div className="flex flex-col gap-4 lg:col-span-5">
            {/* Slot 1: Denny & Akhdan (Founders Hero Featured Card) */}
            <article className="flex flex-1 flex-col justify-between rounded-3xl border border-accent/40 bg-raised/90 p-6 shadow-[0_12px_36px_rgba(79,125,240,0.12)]">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-bold"
                      style={{
                        backgroundColor: foundersHero.avatarBg,
                        color: foundersHero.avatarText,
                      }}
                      aria-hidden="true"
                    >
                      {foundersHero.initials}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-strong">{foundersHero.name}</p>
                      <p className="text-xs text-muted">{pickText(foundersHero.role, locale)}</p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-success/30 bg-success/12 px-3 py-1">
                    <StarRow count={foundersHero.rating} compact />
                  </span>
                </div>

                {foundersHero.headline && (
                  <h3 className="mt-5 text-xl font-semibold leading-snug tracking-[-0.015em] text-strong sm:text-[22px]">
                    &ldquo;{pickText(foundersHero.headline, locale)}&rdquo;
                  </h3>
                )}

                <p className="mt-3 text-sm leading-relaxed text-body">
                  {pickText(foundersHero.quote, locale)}
                </p>
              </div>

              <div className="mt-5 flex flex-wrap gap-2 pt-2">
                {foundersHero.tags.map((tag, i) => (
                  <span
                    key={tag.id}
                    className={
                      i === 0
                        ? "rounded-full border border-chart-2/35 bg-surface-2 px-3 py-1 text-[11px] font-medium text-chart-2"
                        : "rounded-full border border-accent/35 bg-surface-2 px-3 py-1 text-[11px] font-medium text-accent-soft"
                    }
                  >
                    {pickText(tag, locale)}
                  </span>
                ))}
              </div>
            </article>

            {/* Slot 5: Usaha Tiramisu Cake (Bottom Wide Card) */}
            <article className="flex flex-col justify-between rounded-[22px] border border-line/12 bg-surface-2/90 p-5 transition-colors hover:border-line/20">
              <div>
                <StarRow count={tiramisu.rating} />
                <p className="mt-2.5 text-sm leading-relaxed text-body">
                  &ldquo;{pickText(tiramisu.quote, locale)}&rdquo;
                </p>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex flex-wrap gap-1.5">
                  {tiramisu.tags.map((tag, i) => (
                    <span
                      key={tag.id}
                      className={
                        i === 0
                          ? "rounded-full border border-success/30 bg-success/12 px-2.5 py-0.5 text-[11px] font-medium text-success"
                          : "rounded-full border border-line/15 bg-raised px-2.5 py-0.5 text-[11px] font-medium text-muted"
                      }
                    >
                      {pickText(tag, locale)}
                    </span>
                  ))}
                </div>

                <div className="flex items-center gap-2.5">
                  <div className="text-right">
                    <p className="text-[13px] font-semibold text-strong">{tiramisu.name}</p>
                    <p className="text-[11px] text-muted">{pickText(tiramisu.role, locale)}</p>
                  </div>
                  <span
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold"
                    style={{ backgroundColor: tiramisu.avatarBg, color: tiramisu.avatarText }}
                    aria-hidden="true"
                  >
                    {tiramisu.initials}
                  </span>
                </div>
              </div>
            </article>
          </div>

          {/* Column 3 (Right): Top Split (Akhdan + 2 Mode Highlight) + Bottom Full (Token AI) */}
          <div className="flex flex-col gap-4 lg:col-span-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {/* Slot 2: Akhdan (Co-Founder) */}
              <article className="flex flex-col justify-between rounded-[22px] border border-line/12 bg-surface-2/90 p-4 transition-colors hover:border-line/20">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <Quote className="h-5 w-5 text-accent-soft" aria-hidden="true" />
                    {founderAkhdan.tags[0] && (
                      <span className="rounded-full border border-accent/35 bg-accent/15 px-2.5 py-0.5 text-[10px] font-semibold text-accent-soft">
                        {pickText(founderAkhdan.tags[0], locale)}
                      </span>
                    )}
                  </div>
                  <p className="mt-2.5 text-[12.5px] leading-relaxed text-body">
                    &ldquo;{pickText(founderAkhdan.quote, locale)}&rdquo;
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between gap-2 border-t border-line/10 pt-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-bold"
                      style={{
                        backgroundColor: founderAkhdan.avatarBg,
                        color: founderAkhdan.avatarText,
                      }}
                      aria-hidden="true"
                    >
                      {founderAkhdan.initials}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-strong">
                        {founderAkhdan.name}
                      </p>
                      <p className="truncate text-[10px] text-muted">Co-Founder</p>
                    </div>
                  </div>
                </div>
              </article>

              {/* Accent Platform Card: 2 Mode Bisnis */}
              <div className="flex flex-col justify-between rounded-[22px] border border-chart-2/30 bg-raised/85 p-4">
                <div>
                  <span className="inline-flex items-center gap-1 rounded-full border border-accent/35 bg-accent/15 px-2.5 py-0.5 text-[10.5px] font-semibold text-accent-soft">
                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                    {tx(locale, "2 Mode Bisnis", "2 Business Modes")}
                  </span>
                  <p className="mt-3 text-xl font-bold leading-tight text-strong">
                    Offline &amp; Online
                  </p>
                </div>
                <p className="mt-3 text-xs leading-relaxed text-muted">
                  {tx(
                    locale,
                    "Satu tempat untuk cek peta lokasi fisik sekaligus simulasi margin marketplace.",
                    "One place to scout physical map locations and simulate marketplace margins.",
                  )}
                </p>
              </div>
            </div>

            {/* Slot 4: Usaha Token AI (Tinted Glass Card) */}
            <article className="flex flex-1 flex-col justify-between rounded-[22px] border border-chart-2/30 bg-surface-2/95 p-5 shadow-[inset_0_1px_0_rgba(56,189,248,0.12)] transition-colors hover:border-chart-2/50">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold ring-2 ring-chart-2/40"
                      style={{ backgroundColor: tokenAi.avatarBg, color: tokenAi.avatarText }}
                      aria-hidden="true"
                    >
                      {tokenAi.initials}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-strong">{tokenAi.name}</p>
                      <p className="truncate text-[11px] text-muted">
                        {pickText(tokenAi.role, locale)}
                      </p>
                    </div>
                  </div>
                  <StarRow count={tokenAi.rating} compact />
                </div>

                {tokenAi.headline && (
                  <h3 className="mt-4 text-base font-semibold leading-snug text-strong">
                    {pickText(tokenAi.headline, locale)}
                  </h3>
                )}

                <p className="mt-2 text-[13px] leading-relaxed text-body">
                  &ldquo;{pickText(tokenAi.quote, locale)}&rdquo;
                </p>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 pt-2">
                <div className="flex flex-wrap gap-1.5">
                  {tokenAi.tags.map((tag, i) => (
                    <span
                      key={tag.id}
                      className={
                        i === 0
                          ? "rounded-full border border-chart-2/35 bg-surface px-2.5 py-0.5 text-[11px] font-medium text-chart-2"
                          : "rounded-full border border-accent/30 bg-surface px-2.5 py-0.5 text-[11px] font-medium text-accent-soft"
                      }
                    >
                      {pickText(tag, locale)}
                    </span>
                  ))}
                </div>
                <span className="font-mono text-[11px] font-semibold text-success tabular-nums">
                  5.0
                </span>
              </div>
            </article>
          </div>
        </div>
      </div>
    </section>
  );
}
