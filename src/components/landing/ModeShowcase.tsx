"use client";

import { ArrowRight, CheckCircle2, Pause, Play, ShoppingBag, Store } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { cx } from "@/lib/client/cx";
import { tx, useLocale } from "@/lib/client/locale";
import stageStyles from "./FeatureShowcase.module.css";
import styles from "./ModeShowcase.module.css";

const OFFLINE_POIS = [
  { top: "24%", left: "28%", tone: styles.poiAccent },
  { top: "34%", left: "72%", tone: styles.poiSoft },
  { top: "64%", left: "20%", tone: styles.poiAccent },
  { top: "72%", left: "66%", tone: styles.poiSoft },
  { top: "46%", left: "86%", tone: styles.poiAccent },
  { top: "78%", left: "42%", tone: styles.poiSoft },
] as const;

const PRICE_TIERS = [
  { id: "Harga aman", en: "Safe price", height: 44 },
  { id: "Kompetitif", en: "Competitive", height: 68 },
  { id: "Premium", en: "Premium", height: 90 },
] as const;

function VisualOffline() {
  const { locale } = useLocale();

  return (
    <div className={stageStyles.map}>
      <div className={stageStyles.mapGrid} />
      <div className={stageStyles.ring} />
      <div className={cx(stageStyles.ring, stageStyles.ring2)} />
      <div className={cx(stageStyles.ring, stageStyles.ring3)} />
      <div className={stageStyles.pin} />

      {OFFLINE_POIS.map((poi, index) => (
        <span
          key={index}
          className={cx(stageStyles.poi, poi.tone)}
          style={{
            top: poi.top,
            left: poi.left,
            animationDelay: `${index * 0.35}s`,
          }}
        />
      ))}

      <span className={styles.radiusChip}>{tx(locale, "Radius 0,5-2 km", "0.5-2 km radius")}</span>

      <div className={styles.legend}>
        <span className={styles.legendItem}>
          <span className={cx(styles.legendDot, styles.legendDanger)} />
          {tx(locale, "Kompetitor", "Competitors")}
        </span>
        <span className={styles.legendItem}>
          <span className={cx(styles.legendDot, styles.legendSuccess)} />
          {tx(locale, "Permintaan", "Demand")}
        </span>
      </div>
    </div>
  );
}

function VisualOnline() {
  const { locale } = useLocale();

  return (
    <div className={styles.online}>
      <div className={styles.productRow}>
        <span className={styles.thumb}>
          <ShoppingBag className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className={styles.productCopy}>
          <span className={styles.productLabel}>
            {tx(locale, "Produk e-commerce", "E-commerce product")}
          </span>
          <span className={styles.productPrice}>Rp 120.000</span>
        </div>
        <span className={styles.marginChip}>{tx(locale, "Margin sehat", "Healthy margin")}</span>
      </div>

      <div className={styles.chartHead}>
        <span>{tx(locale, "Rentang harga pasar", "Market price range")}</span>
        <span>{tx(locale, "3 skenario", "3 scenarios")}</span>
      </div>

      <div className={styles.priceChart}>
        {PRICE_TIERS.map((tier, index) => (
          <div key={tier.id} className={styles.priceCol}>
            <span
              className={styles.priceBar}
              style={{ height: `${tier.height}%`, animationDelay: `${index * 0.18}s` }}
            />
            <span className={styles.priceLabel}>{tx(locale, tier.id, tier.en)}</span>
          </div>
        ))}
      </div>

      <div className={styles.breakdown}>
        <div className={styles.feeRow}>
          <span>{tx(locale, "Biaya platform", "Platform fee")}</span>
          <span className={styles.feeTrack}>
            <span className={styles.feeFill} style={{ width: "28%" }} />
          </span>
        </div>
        <div className={styles.feeRow}>
          <span>{tx(locale, "Iklan & packing", "Ads & packing")}</span>
          <span className={styles.feeTrack}>
            <span className={styles.feeFill} style={{ width: "18%", animationDelay: "0.15s" }} />
          </span>
        </div>
      </div>

      <div className={styles.netRow}>
        <span>{tx(locale, "Margin bersih", "Net margin")}</span>
        <span className={styles.netTrack}>
          <span className={styles.netFill} />
        </span>
        <CheckCircle2 className="h-4 w-4 shrink-0 text-success" aria-hidden="true" />
      </div>
    </div>
  );
}

type ModeCardProps = {
  icon: LucideIcon;
  eyebrow: string;
  title: string;
  description: string;
  href: string;
  cta: string;
  active: boolean;
  children: ReactNode;
};

function ModeCard({
  icon: Icon,
  eyebrow,
  title,
  description,
  href,
  cta,
  active,
  children,
}: ModeCardProps) {
  const { locale } = useLocale();
  const [userPaused, setUserPaused] = useState(false);
  const paused = userPaused || !active;

  return (
    <article className="mercury-card overflow-hidden rounded-3xl p-2.5">
      <div className={cx(stageStyles.stage, styles.stageTall, paused && stageStyles.paused)}>
        <div className={stageStyles.canvas} aria-hidden="true">
          {children}
        </div>
        <button
          type="button"
          onClick={() => setUserPaused((value) => !value)}
          className={cx(stageStyles.pauseBtn, styles.pauseHit)}
          aria-label={
            userPaused
              ? tx(locale, "Putar animasi", "Play animation")
              : tx(locale, "Jeda animasi", "Pause animation")
          }
        >
          {userPaused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
        </button>
      </div>

      <div className="px-3 pb-3 pt-4 sm:px-4 sm:pb-4">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-accent/20 text-accent-soft">
            <Icon className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-accent-soft">
              {eyebrow}
            </span>
            <h3 className="text-lg font-medium text-strong">{title}</h3>
          </div>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-muted">{description}</p>

        <Link
          href={href}
          prefetch={false}
          className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-accent-soft hover:text-strong"
        >
          <span>{cta}</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}

export function ModeShowcase() {
  const { locale } = useLocale();
  const gridRef = useRef<HTMLDivElement | null>(null);
  const [active, setActive] = useState(false);

  useEffect(() => {
    const element = gridRef.current;
    if (!element) return;

    const observer = new IntersectionObserver(
      (entries) => setActive(Boolean(entries[0]?.isIntersecting)),
      { threshold: 0.05 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={gridRef} className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-2">
      <ModeCard
        icon={Store}
        eyebrow={tx(locale, "Mode Usaha Offline", "Offline Business Mode")}
        title={tx(
          locale,
          "Pemetaan Lokasi & Persaingan Fisik",
          "Location Mapping & Local Competition",
        )}
        description={tx(
          locale,
          "Pilih titik di peta, atur radius 0,5-2 km, lalu evaluasi 32 kategori usaha dari data OpenStreetMap, dan cek daftar izin usaha.",
          "Drop a pin on the map, set a 0.5-2 km radius, evaluate 32 business categories from OpenStreetMap data, and review required permits.",
        )}
        href="/planning/offline"
        cta={tx(locale, "Rancang Usaha Offline", "Plan Offline Business")}
        active={active}
      >
        <VisualOffline />
      </ModeCard>

      <ModeCard
        icon={ShoppingBag}
        eyebrow={tx(locale, "Mode Usaha Online", "Online Business Mode")}
        title={tx(
          locale,
          "Riset Niche Marketplace & Margin Bersih",
          "Marketplace Niche & Net Margin Analysis",
        )}
        description={tx(
          locale,
          "Uji ide produk e-commerce, hitung margin bersih setelah potongan admin, biaya packing, dan iklan, bandingkan harga pasar dengan sumber terverifikasi, serta simulasi BEP online.",
          "Test e-commerce product ideas, compute net margin after platform fees, packing, and ads, benchmark against verified market prices, and run online BEP simulations.",
        )}
        href="/planning/online"
        cta={tx(locale, "Rancang Usaha Online", "Plan Online Business")}
        active={active}
      >
        <VisualOnline />
      </ModeCard>
    </div>
  );
}
