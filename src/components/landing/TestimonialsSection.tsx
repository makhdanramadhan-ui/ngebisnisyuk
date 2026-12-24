"use client";

import { tx, useLocale, type Locale } from "@/lib/client/locale";
import { LANDING_TESTIMONIALS, pickText, type TestimonialEntry } from "@/lib/landing/testimonials";

function Attribution({ entry, locale }: { entry: TestimonialEntry; locale: Locale }) {
  return (
    <div className="flex items-center gap-3">
      <span
        aria-hidden="true"
        className="grid size-10 shrink-0 place-items-center rounded-full bg-surface text-muted ring-1 ring-line/20"
      >
        <svg className="size-6 fill-current" viewBox="0 0 24 24" focusable="false">
          <circle cx="12" cy="7.5" r="4" />
          <path d="M4 20a8 8 0 0 1 16 0v1H4z" />
        </svg>
      </span>
      <div className="min-w-0">
        <p className="text-sm font-semibold text-strong">{entry.name}</p>
        <p className="text-xs text-muted">{pickText(entry.role, locale)}</p>
      </div>
    </div>
  );
}

export function TestimonialsSection() {
  const { locale } = useLocale();

  const founderBagas = LANDING_TESTIMONIALS["founder-bagas"];
  const founderAkhdan = LANDING_TESTIMONIALS["founder-akhdan"];
  const businessOwners = [LANDING_TESTIMONIALS.parfum, LANDING_TESTIMONIALS["token-ai"]];

  return (
    <section id="testimoni" className="scroll-mt-24 pt-4">
      <div className="relative overflow-hidden rounded-3xl border border-line/12 bg-surface p-4 shadow-(--shadow-card) sm:p-8 lg:p-10">
        {/* Restrained ambient glows matching Mercury Dark-Blue palette */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div
            className="absolute -left-32 -top-40 h-[440px] w-[440px] rounded-full opacity-20 dark:opacity-25"
            style={{
              background: "radial-gradient(circle, var(--chart-1) 0%, transparent 70%)",
            }}
          />
          <div
            className="absolute -bottom-40 -right-28 h-[440px] w-[440px] rounded-full opacity-15 dark:opacity-22"
            style={{
              background: "radial-gradient(circle, var(--chart-2) 0%, transparent 70%)",
            }}
          />
          <div
            className="absolute left-1/3 top-1/4 h-[300px] w-[300px] rounded-full opacity-10"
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

        <div className="relative z-10 mt-6 grid items-start gap-4 md:mt-8 md:grid-cols-2 lg:grid-cols-12 lg:gap-x-5 lg:gap-y-3">
          <article className="min-w-0 rounded-[22px] border border-accent/40 bg-raised p-5 sm:p-6 lg:col-span-7 lg:p-8">
            <Attribution entry={founderBagas} locale={locale} />
            {founderBagas.headline && (
              <h3 className="mt-5 text-xl font-semibold leading-snug tracking-[-0.015em] text-strong sm:text-[22px]">
                &ldquo;{pickText(founderBagas.headline, locale)}&rdquo;
              </h3>
            )}
            <p className="mt-3 max-w-prose text-sm leading-relaxed text-body">
              {pickText(founderBagas.quote, locale)}
            </p>
          </article>

          <article className="min-w-0 rounded-[22px] border border-line/12 bg-surface-2 p-5 sm:p-6 lg:col-span-5 lg:mt-10">
            <p className="text-sm leading-relaxed text-body">
              {pickText(founderAkhdan.quote, locale)}
            </p>
            <div className="mt-5 border-t border-line/10 pt-4">
              <Attribution entry={founderAkhdan} locale={locale} />
            </div>
          </article>

          {businessOwners.map((entry) => (
            <article
              key={entry.id}
              className={`min-w-0 rounded-[22px] border border-line/12 bg-surface-2 p-5 sm:p-6 ${entry.slot === "parfum" ? "lg:col-span-5 lg:mt-6" : "lg:col-span-7"}`}
            >
              <div>
                {entry.headline && (
                  <h3 className="text-base font-semibold leading-snug text-strong">
                    {pickText(entry.headline, locale)}
                  </h3>
                )}
                <p className="mt-3 max-w-prose text-sm leading-relaxed text-body">
                  &ldquo;{pickText(entry.quote, locale)}&rdquo;
                </p>
              </div>
              <div className="mt-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-line/10 pt-4">
                <Attribution entry={entry} locale={locale} />
                {entry.shop && (
                  <a
                    href={entry.shop.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 min-w-11 cursor-pointer items-center rounded-sm text-sm font-medium text-accent-soft underline underline-offset-4 hover:text-strong hover:decoration-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-soft active:underline-offset-2"
                  >
                    {pickText(entry.shop.label, locale)}
                    <span className="sr-only">{` (${entry.name})`}</span>
                  </a>
                )}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
