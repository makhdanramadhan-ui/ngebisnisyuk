"use client";

import { AiAdviceCards } from "@/components/report/AiAdviceCards";
import { CATEGORY_META } from "@/lib/client/constants";
import { formatNumber, formatRupiah } from "@/lib/client/format";
import { tx, useLocale } from "@/lib/client/locale";
import { isSafeHttpUrl } from "@/lib/online/types";
import type { PublicShareRecord } from "@/lib/supabase/shares";

export function PublicShareView({ share }: { share: PublicShareRecord }) {
  const { locale } = useLocale();

  if (share.snapshot.planType === "online") {
    const { analysis, title } = share.snapshot;
    return (
      <main className="mx-auto w-full max-w-[1100px] px-4 pb-20 pt-8 sm:px-6">
        <div className="mb-6">
          <span className="text-xs font-medium uppercase tracking-[0.06em] text-accent-soft">
            {tx(
              locale,
              "Snapshot Publik · Usaha Online (Baca-Saja)",
              "Public Snapshot · Online Business (Read-Only)",
            )}
          </span>
          <h1 className="mt-1 text-2xl font-[480] text-strong sm:text-3xl">
            {title || analysis.nicheLabel}
          </h1>
          <p className="mt-1 text-sm text-muted">
            {analysis.businessIdea} · Platform: {analysis.platform} ·{" "}
            {tx(locale, "Sumber", "Source")}: {analysis.dataSource}
            {analysis.measuredConfidence ? ` (${analysis.measuredConfidence})` : ""} ·{" "}
            {analysis.retrievedAt ?? analysis.diverifikasiPada}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="mercury-card rounded-2xl p-5">
            <p className="text-xs text-muted">{tx(locale, "Skor Peluang", "Opportunity Score")}</p>
            <p className="mt-1 text-2xl font-semibold text-strong">
              {analysis.score !== null
                ? `${analysis.score}/100`
                : tx(locale, "Belum cukup sampel", "Insufficient samples")}
            </p>
            <p className="mt-0.5 text-xs text-muted">
              {analysis.label ?? tx(locale, "Tanpa pembanding pasar", "No market benchmark")}
            </p>
          </div>
          <div className="mercury-card rounded-2xl p-5">
            <p className="text-xs text-muted">
              {tx(locale, "Margin Bersih / Unit", "Net Margin / Unit")}
            </p>
            <p
              className={`mt-1 text-2xl font-semibold tabular-nums ${analysis.netMarginPerUnit < 0 ? "text-danger" : "text-strong"}`}
            >
              {formatRupiah(analysis.netMarginPerUnit, locale)}
            </p>
            <p className="mt-0.5 text-xs text-muted">
              <span className={analysis.netMarginPct < 0 ? "font-medium text-danger" : undefined}>
                {analysis.netMarginPct}%
              </span>{" "}
              {tx(locale, "dari harga jual", "of selling price")}
            </p>
          </div>
          <div className="mercury-card rounded-2xl p-5">
            <p className="text-xs text-muted">
              {tx(locale, "Harga Rencana vs Median", "Planned Price vs Median")}
            </p>
            <p className="mt-1 text-2xl font-semibold text-strong">
              {formatRupiah(analysis.plannedPrice, locale)}
            </p>
            <p className="mt-0.5 text-xs text-muted">
              {analysis.hasMarketSample === false
                ? tx(locale, "Belum ada sampel kompetitor", "No competitor samples yet")
                : `${tx(locale, "Median pasar", "Market median")} ${formatRupiah(analysis.priceStats.median, locale)}`}
            </p>
          </div>
        </div>

        {analysis.competitors.length > 0 && (
          <section className="mercury-card mt-6 rounded-2xl p-5">
            <h2 className="text-sm font-semibold text-strong">
              {tx(
                locale,
                `Kompetitor Pembanding (${analysis.competitors.length})`,
                `Comparable Competitors (${analysis.competitors.length})`,
              )}
            </h2>
            <div className="mt-3 divide-y divide-line/10">
              {analysis.competitors.map((comp) => (
                <div
                  key={comp.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-medium text-strong">{comp.name}</p>
                    <p className="text-muted">
                      {comp.shopName} · {comp.platform} · {tx(locale, "Sumber", "Source")}:{" "}
                      {comp.dataSource ?? "benchmark"} ·{" "}
                      {comp.dataSource === "live" &&
                      comp.provenance?.verificationStatus === "verified"
                        ? tx(locale, "Sumber Live", "Live Source")
                        : comp.isManual
                          ? tx(locale, "Manual (belum diverifikasi)", "Manual (unverified)")
                          : comp.provenance?.sourceName?.includes("Salinan klien")
                            ? tx(locale, "Salinan klien", "Client-retained")
                            : tx(locale, "Acuan ilustrasi", "Illustrative")}
                      {comp.link && isSafeHttpUrl(comp.link) && (
                        <>
                          {" · "}
                          <a
                            href={comp.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-accent-soft underline underline-offset-2"
                          >
                            {tx(locale, "Lihat produk", "View product")}
                          </a>
                        </>
                      )}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-strong">{formatRupiah(comp.price, locale)}</p>
                    <p className="text-muted">
                      {comp.monthlySold != null
                        ? `${formatNumber(comp.monthlySold, 0, locale)} ${tx(locale, "terjual/bln", "sold/mo")}`
                        : comp.reviewCount != null
                          ? `${formatNumber(comp.reviewCount, 0, locale)} ${tx(locale, "ulasan", "reviews")}`
                          : tx(locale, "Volume belum tersedia", "Volume unavailable")}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>
    );
  }

  const { address, lat, lng, radiusKm, scores, businessPlan, aiAdvice, osmMeta, title } =
    share.snapshot;
  const topCategories = [...scores.categories]
    .sort((a, b) => (b.score ?? -1) - (a.score ?? -1))
    .slice(0, 6);

  return (
    <main className="mx-auto w-full max-w-[1100px] px-4 pb-20 pt-8 sm:px-6">
      <div className="mb-6">
        <span className="text-xs font-medium uppercase tracking-[0.06em] text-accent-soft">
          {tx(
            locale,
            "Snapshot Publik · Analisis Lokasi (Baca-Saja)",
            "Public Snapshot · Location Analysis (Read-Only)",
          )}
        </span>
        <h1 className="mt-1 text-2xl font-[480] text-strong sm:text-3xl">
          {title || address || `${lat.toFixed(4)}, ${lng.toFixed(4)}`}
        </h1>
        <p className="mt-1 text-sm text-muted">
          Radius {radiusKm} km · {tx(locale, "Keyakinan data", "Data confidence")}:{" "}
          {scores.confidence.level} ({scores.totalBusinesses} {tx(locale, "titik usaha", "POIs")})
          {osmMeta
            ? ` · ${tx(locale, "Sumber OSM", "OSM Source")}: ${osmMeta.dataSource}${osmMeta.isStale ? " (stale)" : ""}`
            : ""}
        </p>
      </div>

      {businessPlan?.jenis && (
        <div className="mercury-card mb-6 rounded-2xl p-5 text-sm">
          <p className="text-xs text-muted">{tx(locale, "Rencana Usaha", "Business Plan")}</p>
          <p className="mt-1 font-medium text-strong">{businessPlan.jenis}</p>
        </div>
      )}

      <section className="mercury-card rounded-2xl p-5">
        <h2 className="text-sm font-semibold text-strong">
          {tx(locale, "Peringkat Kategori Teratas", "Top Category Rankings")}
        </h2>
        <div className="mt-3 divide-y divide-line/10">
          {topCategories.map((cat) => {
            const meta = CATEGORY_META[cat.category];
            return (
              <div key={cat.category} className="flex items-center justify-between py-2.5 text-xs">
                <span className="font-medium text-strong">{meta?.label ?? cat.name}</span>
                <span className="text-muted">
                  {tx(locale, "Kompetitor", "Competitors")}: {cat.competitorCount} ·{" "}
                  {tx(locale, "Skor", "Score")}:{" "}
                  <strong className="text-strong">{cat.score ?? "N/A"}</strong>
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {aiAdvice && (
        <section className="mercury-card mt-6 rounded-2xl p-5">
          <h2 className="mb-4 text-sm font-semibold text-strong">
            {tx(locale, "Ringkasan Rekomendasi AI", "AI Recommendations Summary")}
          </h2>
          <AiAdviceCards advice={aiAdvice} />
        </section>
      )}
    </main>
  );
}
