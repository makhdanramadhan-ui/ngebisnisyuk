"use client";

import { tx, useLocale } from "@/lib/client/locale";
import { LANDING_TESTIMONIALS, pickText } from "@/lib/landing/testimonials";

export function TestimonialsSection() {
  const { locale } = useLocale();

  const founderBagas = LANDING_TESTIMONIALS["founder-bagas"];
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
            className="absolute -left-32 -top-40 h-[440px] w-[440px] rounded-full opacity-20 blur-[110px] dark:opacity-25"
            style={{
              background: "radial-gradient(circle, var(--chart-1) 0%, transparent 70%)",
            }}
          />
          <div
            className="absolute -bottom-40 -right-28 h-[440px] w-[440px] rounded-full opacity-15 blur-[110px] dark:opacity-22"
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

        {/* Section Header (clean, no rating pill) */}
        <div className="relative z-10 max-w-3xl">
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

        {/* Clean 3-Column Bento Grid: 5 Testimonial Cards only (exact FigCraft layout) */}
        <div className="relative z-10 mt-8 grid grid-cols-1 items-start gap-4 lg:grid-cols-12">
          {/* Column 1 (Left): Pemilik Usaha Parfum */}
          <div className="lg:col-span-3">
            <article className="flex min-h-[340px] flex-col justify-between rounded-[22px] border border-line/12 bg-surface-2/90 p-5 transition-colors hover:border-line/20">
              <div>
                {parfum.headline && (
                  <h3 className="text-base font-semibold leading-snug text-strong">
                    {pickText(parfum.headline, locale)}
                  </h3>
                )}
                <p className="mt-3 text-[13px] leading-relaxed text-body">
                  {pickText(parfum.quote, locale)}
                </p>
              </div>

              <div className="mt-8 flex items-center gap-2.5 border-t border-line/10 pt-4">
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
          </div>

          {/* Column 2 (Center - Wider): Bagas Hero + Pemilik Tiramisu Cake */}
          <div className="flex flex-col gap-4 lg:col-span-5">
            {/* Slot 1: Bagas (Co-Founder Hero Featured Card) */}
            <article className="flex flex-col justify-between rounded-3xl border border-accent/40 bg-raised/90 p-6 shadow-[0_12px_36px_rgba(79,125,240,0.12)]">
              <div>
                <div className="flex items-center gap-3">
                  <span
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-bold"
                    style={{
                      backgroundColor: founderBagas.avatarBg,
                      color: founderBagas.avatarText,
                    }}
                    aria-hidden="true"
                  >
                    {founderBagas.initials}
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-strong">{founderBagas.name}</p>
                    <p className="text-xs text-muted">{pickText(founderBagas.role, locale)}</p>
                  </div>
                </div>

                {founderBagas.headline && (
                  <h3 className="mt-5 text-xl font-semibold leading-snug tracking-[-0.015em] text-strong sm:text-[22px]">
                    &ldquo;{pickText(founderBagas.headline, locale)}&rdquo;
                  </h3>
                )}

                <p className="mt-3 text-sm leading-relaxed text-body">
                  {pickText(founderBagas.quote, locale)}
                </p>
              </div>
            </article>

            {/* Slot 5: Pemilik Tiramisu Cake */}
            <article className="flex flex-col justify-between rounded-[22px] border border-line/12 bg-surface-2/90 p-5 transition-colors hover:border-line/20">
              <p className="text-sm leading-relaxed text-body">
                &ldquo;{pickText(tiramisu.quote, locale)}&rdquo;
              </p>

              <div className="mt-6 flex items-center justify-end gap-2.5">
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
            </article>
          </div>

          {/* Column 3 (Right): Akhdan (Top) + Pemilik Usaha Token AI (Bottom) */}
          <div className="flex flex-col gap-4 lg:col-span-4">
            {/* Slot 2: Akhdan (Co-Founder - AI Assistant Strategy) */}
            <article className="flex flex-col justify-between rounded-[22px] border border-line/12 bg-surface-2/90 p-5 transition-colors hover:border-line/20">
              <p className="text-[13.5px] leading-relaxed text-body">
                {pickText(founderAkhdan.quote, locale)}
              </p>

              <div className="mt-5 flex items-center gap-2.5 border-t border-line/10 pt-3.5">
                <span
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-bold"
                  style={{
                    backgroundColor: founderAkhdan.avatarBg,
                    color: founderAkhdan.avatarText,
                  }}
                  aria-hidden="true"
                >
                  {founderAkhdan.initials}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-strong">{founderAkhdan.name}</p>
                  <p className="truncate text-[11px] text-muted">
                    {pickText(founderAkhdan.role, locale)}
                  </p>
                </div>
              </div>
            </article>

            {/* Slot 4: Pemilik Usaha Token AI (Tinted Cyan-Indigo Glass Card) */}
            <article className="flex flex-col justify-between rounded-[22px] border border-chart-2/35 bg-surface-2/95 p-5 shadow-[inset_0_1px_0_rgba(56,189,248,0.12)] transition-colors hover:border-chart-2/50">
              <div>
                <div className="flex items-center gap-3">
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

                {tokenAi.headline && (
                  <h3 className="mt-4 text-base font-semibold leading-snug text-strong">
                    {pickText(tokenAi.headline, locale)}
                  </h3>
                )}

                <p className="mt-2.5 text-[13px] leading-relaxed text-body">
                  &ldquo;{pickText(tokenAi.quote, locale)}&rdquo;
                </p>
              </div>
            </article>
          </div>
        </div>
      </div>
    </section>
  );
}
