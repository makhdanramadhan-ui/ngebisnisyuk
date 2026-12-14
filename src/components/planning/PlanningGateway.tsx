"use client";

import Image from "next/image";
import Link from "next/link";
import { OnboardingBanner } from "@/components/planning/OnboardingBanner";
import { tx, useLocale } from "@/lib/client/locale";

const onlineProducts = [
  {
    name: "Kopi Susu",
    price: "Rp 18.000",
    image: "/images/planning/kopi-susu.jpg",
  },
  {
    name: "Croissant",
    price: "Rp 22.000",
    image: "/images/planning/croissant.jpg",
  },
];

function MarketplacePreview() {
  return (
    <div
      aria-hidden="true"
      className="relative overflow-hidden rounded-[18px] border border-white/10 bg-[#13131c] p-4 lg:w-[280px]"
    >
      <span className="text-[8px] font-medium uppercase tracking-[0.18em] text-white/40">
        Marketplace
      </span>

      <div className="mt-3 grid grid-cols-2 gap-3">
        {onlineProducts.map((product) => (
          <div key={product.name} className="rounded-xl border border-white/10 bg-[#1e1e2a] p-2.5">
            <div className="relative h-[76px] w-full overflow-hidden rounded-lg bg-[#13131c]">
              <Image
                src={product.image}
                alt=""
                fill
                sizes="(min-width: 1024px) 100px, 40vw"
                className="object-cover"
              />
              <div className="pointer-events-none absolute inset-0 bg-[#13131c]/10" />
            </div>
            <p className="mt-2.5 text-[10.5px] leading-tight text-white/90">{product.name}</p>
            <p className="mt-1 text-[11px] font-semibold tracking-tight text-[#9cb4e8]">
              {product.price}
            </p>
            <p className="mt-1.5 text-[8px] text-white/45">
              <span className="text-[#fc9b6f]">4.9</span> (128)
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

function StorePreview({ locale }: { locale: "id" | "en" }) {
  return (
    <div
      aria-hidden="true"
      className="relative h-[210px] w-full overflow-hidden rounded-[18px] border border-white/10 bg-[#13131c] sm:h-[232px] lg:w-[320px]"
    >
      <Image
        src="/images/planning/toko-offline-senja.jpg"
        alt=""
        fill
        sizes="(min-width: 1024px) 320px, 100vw"
        className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
      />
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "linear-gradient(180deg, rgba(19,19,28,0.08) 0%, rgba(19,19,28,0) 45%, rgba(19,19,28,0.55) 100%)",
        }}
      />
      <span className="absolute left-3 top-3 rounded-full border border-white/15 bg-black/30 px-2.5 py-1 text-[9px] font-medium uppercase tracking-[0.12em] text-white/75 backdrop-blur-sm">
        {tx(locale, "Radius 1,2 km", "1.2 km Radius")}
      </span>
      <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 text-[9px] font-medium text-white/60">
        <span className="h-1.5 w-1.5 rounded-full bg-info" />
        {tx(locale, "Sekitar lokasi", "Around location")}
      </span>
    </div>
  );
}

export function PlanningGateway() {
  const { locale } = useLocale();

  return (
    <main className="relative isolate flex flex-1 flex-col overflow-hidden bg-canvas">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 -top-[220px] h-[520px]"
        style={{
          background:
            "linear-gradient(180deg, rgba(82,102,235,0.16) 0%, rgba(82,102,235,0.05) 45%, transparent 100%)",
        }}
      />

      <div className="relative mx-auto flex w-full max-w-[1360px] flex-1 flex-col px-4 pb-6 pt-10 sm:px-6 sm:pt-12 lg:px-8 lg:pb-14 lg:pt-[54px]">
        <OnboardingBanner
          surface="gateway"
          titleId="Baru pertama kali? Begini alur perencanaan bisnisnya:"
          titleEn="First time here? Here is how the planning flow works:"
          stepsId={[
            "Pilih mode Offline (lokasi fisik) atau Online (marketplace)",
            "Isi kategori/niche, titik lokasi atau harga, lalu jalankan analisis",
            "Buka Dashboard untuk simulasi BEP, rencana 30 hari, bandingkan & ekspor PDF",
          ]}
          stepsEn={[
            "Choose Offline mode (physical location) or Online mode (marketplace)",
            "Pick your category/niche, location pin or pricing, then run analysis",
            "Open Dashboard for BEP simulation, 30-day plan, comparison & PDF export",
          ]}
        />

        <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-accent-soft">
          {tx(locale, "Mulai Rencana", "Start Planning")}
        </p>

        <h1 className="mt-3 max-w-[820px] text-balance text-[38px] font-semibold leading-[1.06] tracking-[-0.028em] text-strong sm:text-[46px] lg:text-[54px] lg:leading-[58px] lg:tracking-[-1.2px]">
          {tx(locale, "Mau merencanakan usaha", "What kind of business")}
          <br className="hidden sm:block" /> {tx(locale, "seperti apa?", "are you planning?")}
        </h1>

        <div className="mt-12 grid grid-cols-1 gap-8 sm:mt-16 lg:mt-auto lg:pt-16 lg:grid-cols-[672fr_608fr]">
          <Link
            href="/planning/offline"
            className="group relative flex min-h-0 flex-col overflow-hidden rounded-[24px] border border-line/10 bg-surface p-6 transition-[transform,border-color] duration-300 hover:-translate-y-0.5 hover:border-line/20 motion-reduce:transition-none motion-reduce:hover:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-soft lg:min-h-[344px] lg:p-7"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[160px]"
              style={{
                background:
                  "linear-gradient(180deg, rgba(82,102,235,0.16) 0%, rgba(82,102,235,0) 100%)",
              }}
            />

            <div className="relative z-10 grid gap-6 lg:h-full lg:grid-cols-[1fr_320px] lg:grid-rows-[1fr_auto] lg:gap-x-6 lg:gap-y-4">
              <div className="lg:col-start-1 lg:row-start-1 lg:pt-4">
                <h2 className="text-[29px] font-semibold leading-tight tracking-[-0.02em] text-strong">
                  {tx(locale, "Bisnis Offline", "Offline Business")}
                </h2>
                <p className="mt-2 max-w-[260px] text-xs leading-relaxed text-muted">
                  {tx(
                    locale,
                    "Peta kompetitor radius 0,5–2 km, faktor permintaan sekitar, & izin lokasi.",
                    "Competitor map within 0.5–2 km, local demand drivers, & permit checklist.",
                  )}
                </p>
              </div>

              <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-start">
                <StorePreview locale={locale} />
              </div>

              <span className="inline-flex h-11 w-[176px] items-center justify-center rounded-full bg-accent text-[13.5px] font-medium text-white transition-colors duration-300 group-hover:bg-accent-hover lg:col-start-1 lg:row-start-2">
                {tx(locale, "Rancang Offline", "Plan Offline")}
              </span>
            </div>
          </Link>

          <Link
            href="/planning/online"
            className="group relative flex min-h-0 flex-col overflow-hidden rounded-[24px] border border-line/10 bg-surface p-6 transition-[transform,border-color] duration-300 hover:-translate-y-0.5 hover:border-line/20 motion-reduce:transition-none motion-reduce:hover:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-info lg:min-h-[344px] lg:p-7"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[160px]"
              style={{
                background:
                  "linear-gradient(180deg, rgba(119,190,207,0.14) 0%, rgba(119,190,207,0) 100%)",
              }}
            />

            <div className="relative z-10 grid gap-6 lg:h-full lg:grid-cols-[1fr_280px] lg:grid-rows-[1fr_auto] lg:gap-x-6 lg:gap-y-4">
              <div className="lg:col-start-1 lg:row-start-1 lg:pt-4">
                <h2 className="text-[27px] font-semibold leading-tight tracking-[-0.02em] text-strong">
                  {tx(locale, "Bisnis Online", "Online Business")}
                </h2>
                <p className="mt-2 max-w-[260px] text-xs leading-relaxed text-muted">
                  {tx(
                    locale,
                    "Benchmark harga Shopee & Tokopedia, margin bersih setelah potongan, & BEP.",
                    "Shopee & Tokopedia price benchmarks, net margin after fees, & BEP.",
                  )}
                </p>
              </div>

              <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-start">
                <MarketplacePreview />
              </div>

              <span className="inline-flex h-11 w-[168px] items-center justify-center rounded-full bg-[#77becf] text-[13.5px] font-medium text-[#0c1a1d] transition-[filter] duration-300 group-hover:brightness-105 lg:col-start-1 lg:row-start-2">
                {tx(locale, "Rancang Online", "Plan Online")}
              </span>
            </div>
          </Link>
        </div>
      </div>
    </main>
  );
}
