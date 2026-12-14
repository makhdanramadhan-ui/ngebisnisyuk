import { CATEGORY_META } from "@/lib/client/constants";
import { formatNumber, formatRupiah } from "@/lib/client/format";
import type { PublicShareRecord } from "@/lib/supabase/shares";

export function PublicShareView({ share }: { share: PublicShareRecord }) {
  if (share.snapshot.planType === "online") {
    const { analysis, title } = share.snapshot;
    return (
      <main className="mx-auto w-full max-w-[1100px] px-4 pb-20 pt-8 sm:px-6">
        <div className="mb-6">
          <span className="text-xs font-medium uppercase tracking-[0.06em] text-accent-soft">
            Snapshot Publik · Usaha Online (Baca-Saja)
          </span>
          <h1 className="mt-1 text-2xl font-[480] text-strong sm:text-3xl">
            {title || analysis.nicheLabel}
          </h1>
          <p className="mt-1 text-sm text-muted">
            {analysis.businessIdea} · Platform: {analysis.platform} · Sumber: {analysis.dataSource}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="mercury-card rounded-2xl p-5">
            <p className="text-xs text-muted">Skor Peluang</p>
            <p className="mt-1 text-2xl font-semibold text-strong">
              {analysis.score !== null ? `${analysis.score}/100` : "Belum cukup sampel"}
            </p>
            <p className="mt-0.5 text-xs text-muted">{analysis.label ?? "Tanpa pembanding pasar"}</p>
          </div>
          <div className="mercury-card rounded-2xl p-5">
            <p className="text-xs text-muted">Margin Bersih / Unit</p>
            <p className="mt-1 text-2xl font-semibold text-strong">
              {formatRupiah(analysis.netMarginPerUnit)}
            </p>
            <p className="mt-0.5 text-xs text-muted">{analysis.netMarginPct}% dari harga jual</p>
          </div>
          <div className="mercury-card rounded-2xl p-5">
            <p className="text-xs text-muted">Harga Rencana vs Median</p>
            <p className="mt-1 text-2xl font-semibold text-strong">
              {formatRupiah(analysis.plannedPrice)}
            </p>
            <p className="mt-0.5 text-xs text-muted">
              {analysis.hasMarketSample === false
                ? "Belum ada sampel kompetitor"
                : `Median pasar ${formatRupiah(analysis.priceStats.median)}`}
            </p>
          </div>
        </div>

        {analysis.competitors.length > 0 && (
          <section className="mercury-card mt-6 rounded-2xl p-5">
            <h2 className="text-sm font-semibold text-strong">
              Kompetitor Pembanding ({analysis.competitors.length})
            </h2>
            <div className="mt-3 divide-y divide-line/60">
              {analysis.competitors.map((comp) => (
                <div key={comp.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs">
                  <div>
                    <p className="font-medium text-strong">{comp.name}</p>
                    <p className="text-muted">
                      {comp.shopName} · {comp.platform} · Sumber: {comp.dataSource ?? "benchmark"}
                      {comp.provenance?.verificationStatus === "unverified" ? " (acuan)" : ""}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-strong">{formatRupiah(comp.price)}</p>
                    <p className="text-muted">
                      {comp.monthlySold != null
                        ? `${formatNumber(comp.monthlySold, 0)} terjual/bln`
                        : comp.reviewCount != null
                          ? `${formatNumber(comp.reviewCount, 0)} ulasan`
                          : "Volume belum tersedia"}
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
          Snapshot Publik · Analisis Lokasi (Baca-Saja)
        </span>
        <h1 className="mt-1 text-2xl font-[480] text-strong sm:text-3xl">
          {title || address || `${lat.toFixed(4)}, ${lng.toFixed(4)}`}
        </h1>
        <p className="mt-1 text-sm text-muted">
          Radius {radiusKm} km · Keyakinan data: {scores.confidence.level} ({scores.totalBusinesses}{" "}
          titik usaha)
          {osmMeta ? ` · Sumber OSM: ${osmMeta.dataSource}${osmMeta.isStale ? " (stale)" : ""}` : ""}
        </p>
      </div>

      {businessPlan?.jenis && (
        <div className="mercury-card mb-6 rounded-2xl p-5 text-sm">
          <p className="text-xs text-muted">Rencana Usaha</p>
          <p className="mt-1 font-medium text-strong">{businessPlan.jenis}</p>
        </div>
      )}

      <section className="mercury-card rounded-2xl p-5">
        <h2 className="text-sm font-semibold text-strong">Peringkat Kategori Teratas</h2>
        <div className="mt-3 divide-y divide-line/60">
          {topCategories.map((cat) => {
            const meta = CATEGORY_META[cat.category];
            return (
              <div key={cat.category} className="flex items-center justify-between py-2.5 text-xs">
                <span className="font-medium text-strong">{meta?.label ?? cat.name}</span>
                <span className="text-muted">
                  Kompetitor: {cat.competitorCount} · Skor:{" "}
                  <strong className="text-strong">{cat.score ?? "N/A"}</strong>
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {aiAdvice && (
        <section className="mercury-card mt-6 rounded-2xl p-5">
          <h2 className="text-sm font-semibold text-strong">Ringkasan Rekomendasi AI</h2>
          <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-3 text-xs">
            <div>
              <p className="font-semibold text-strong">Kelebihan</p>
              <ul className="mt-1 list-disc pl-4 text-muted space-y-1">
                {aiAdvice.kelebihan.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
            <div>
              <p className="font-semibold text-strong">Risiko</p>
              <ul className="mt-1 list-disc pl-4 text-muted space-y-1">
                {aiAdvice.risiko.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
            <div>
              <p className="font-semibold text-strong">Strategi</p>
              <ul className="mt-1 list-disc pl-4 text-muted space-y-1">
                {aiAdvice.strategi.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
