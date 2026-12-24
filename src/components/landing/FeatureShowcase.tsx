"use client";

import {
  ArrowRight,
  BarChart3,
  Calculator,
  ClipboardCheck,
  FileText,
  MapPin,
  Pause,
  Play,
  Sparkles,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { cx } from "@/lib/client/cx";
import { tx, useLocale } from "@/lib/client/locale";
import styles from "./FeatureShowcase.module.css";

type Feature = {
  id: "map" | "score" | "bep" | "ai" | "report";
  icon: LucideIcon;
  titleId: string;
  titleEn: string;
  descId: string;
  descEn: string;
};

const FEATURES: Feature[] = [
  {
    id: "map",
    icon: MapPin,
    titleId: "Pemetaan Potensi Lokasi",
    titleEn: "Location Potential Mapping",
    descId:
      "Pahami lingkungan sekitar calon tempat usaha Anda—mulai dari pusat keramaian, sumber pelanggan, hingga usaha sejenis di radius 0,5–2 km.",
    descEn:
      "Understand the area around your prospective spot—from crowd hubs and customer drivers to nearby competitors within a 0.5–2 km radius.",
  },
  {
    id: "score",
    icon: BarChart3,
    titleId: "Skor Peluang & Rekomendasi Usaha",
    titleEn: "Opportunity Score & Business Ranking",
    descId:
      "Dapatkan skor objektif 0–100 dan rekomendasi jenis usaha paling cocok berdasarkan kampus, sekolah, kantor, permukiman, faskes, dan transportasi.",
    descEn:
      "Get an objective 0–100 score and category rankings based on campuses, schools, offices, housing, healthcare, and transit.",
  },
  {
    id: "bep",
    icon: Calculator,
    titleId: "Simulasi Modal & Balik Modal (BEP)",
    titleEn: "Capital & Break-Even Simulation (BEP)",
    descId:
      "Rencanakan modal awal, harga jual, biaya bulanan, dan estimasi waktu balik modal dari target penjualan harian Anda sendiri.",
    descEn:
      "Plan initial capital, selling price, monthly expenses, and payback timeline from your own daily sales targets.",
  },
  {
    id: "ai",
    icon: Sparkles,
    titleId: "AI Business Advisor + Checklist Izin",
    titleEn: "AI Business Advisor + Permit Checklist",
    descId:
      "Dapatkan strategi membangun bisnis yang merujuk langsung pada data hitungan Anda, lengkap dengan daftar izin resmi OSS-RBA dan Halal.",
    descEn:
      "Get actionable strategy and a 30-day plan grounded directly in your computed metrics, plus official OSS-RBA and Halal permit checklists.",
  },
  {
    id: "report",
    icon: FileText,
    titleId: "Laporan Rencana Bisnis & Ekspor PDF",
    titleEn: "Business Plan Reports & PDF Export",
    descId:
      "Simpan seluruh rencana bisnis di akun Anda, bagikan ke rekan atau investor, dan unduh dokumen PDF ringkas siap cetak.",
    descEn:
      "Save every business plan to your account, share revocable read-only links, and download print-ready PDF reports.",
  },
];

const POIS = [
  { top: "24%", left: "30%", color: "#6e92e0" },
  { top: "32%", left: "72%", color: "#4f7df0" },
  { top: "62%", left: "20%", color: "#3b63c8" },
  { top: "70%", left: "64%", color: "#2e4ea6" },
  { top: "46%", left: "86%", color: "#5a84e6" },
  { top: "78%", left: "42%", color: "#c8b6f0" },
];

const BAR_HEIGHTS = [42, 66, 54, 88, 38, 72, 58, 80];

const BEP_FIELDS = [
  {
    labelId: "Modal awal",
    labelEn: "Initial capital",
    valueId: "Rp 25.000.000",
    valueEn: "Rp 25.000.000",
  },
  {
    labelId: "Harga jual",
    labelEn: "Selling price",
    valueId: "Rp 12.000",
    valueEn: "Rp 12.000",
  },
  {
    labelId: "Penjualan/hari",
    labelEn: "Sales/day",
    valueId: "60 porsi",
    valueEn: "60 servings",
  },
];

const PERMIT_CHECKS = ["NIB (OSS-RBA)", "Sertifikat Halal", "Sertifikat PIRT"];

const STEPS = [
  { id: "Pilih jenis usaha & titik lokasi di peta", en: "Pick a business type & map location" },
  { id: "Tinjau skor, grafik & simulasi BEP", en: "Review scores, charts & BEP simulation" },
  {
    id: "Tanya AI Advisor & unduh laporan PDF",
    en: "Ask the AI Advisor & download the PDF report",
  },
];

function VisualMap() {
  return (
    <div className={styles.map}>
      <div className={styles.mapGrid} />
      <div className={styles.ring} />
      <div className={cx(styles.ring, styles.ring2)} />
      <div className={cx(styles.ring, styles.ring3)} />
      <div className={styles.pin} />
      {POIS.map((poi, i) => (
        <span
          key={i}
          className={styles.poi}
          style={{
            top: poi.top,
            left: poi.left,
            background: poi.color,
            boxShadow: `0 0 8px ${poi.color}`,
            animationDelay: `${i * 0.35}s`,
          }}
        />
      ))}
    </div>
  );
}

function VisualScore() {
  const { locale } = useLocale();

  return (
    <div className={styles.scoreWrap}>
      <div className={styles.scoreLeft}>
        <div className={styles.donut}>
          <svg viewBox="0 0 80 80" className="h-full w-full">
            <circle cx="40" cy="40" r="30" className={styles.donutTrack} />
            <circle cx="40" cy="40" r="30" className={styles.donutValue} />
          </svg>
          <div className={styles.scoreCenter}>
            <span className={cx(styles.scoreNum, "tabular-nums")}>82</span>
          </div>
        </div>
        <span className={styles.scoreBadge}>{tx(locale, "Berpeluang", "Promising")}</span>
      </div>
      <div className={styles.barsWrap}>
        {BAR_HEIGHTS.map((h, i) => (
          <span
            key={i}
            className={styles.bar}
            style={{ height: `${h}%`, animationDelay: `${i * 0.12}s` }}
          />
        ))}
      </div>
    </div>
  );
}

function VisualBep() {
  const { locale } = useLocale();

  return (
    <div className={styles.bepWrap}>
      <div className={styles.formCol}>
        {BEP_FIELDS.map((field, i) => (
          <div key={field.labelId} className={styles.field}>
            <div className={styles.fieldLabel}>{tx(locale, field.labelId, field.labelEn)}</div>
            <div className={styles.fieldValue}>{tx(locale, field.valueId, field.valueEn)}</div>
            <span className={styles.fieldBar} style={{ animationDelay: `${i * 0.25}s` }} />
          </div>
        ))}
      </div>
      <div className={styles.chartWrap}>
        <span className={styles.bepChip}>{tx(locale, "BEP bulan ke-7", "BEP month 7")}</span>
        <svg viewBox="0 0 160 100" preserveAspectRatio="none" className="h-full w-full">
          <polyline points="6,84 34,72 60,58 88,44 118,30 150,16" className={styles.chartLine} />
          <circle cx="150" cy="16" r="3.5" className={styles.marker} />
        </svg>
      </div>
    </div>
  );
}

function VisualAi() {
  const { locale } = useLocale();

  return (
    <div className={styles.aiWrap}>
      <div className={cx(styles.bubble, styles.bubbleOut)}>
        {tx(
          locale,
          "Lokasi ini dekat kampus, potensi ramai.",
          "This spot is near campus, high foot traffic.",
        )}
      </div>
      <div className={styles.typing}>
        <span className={styles.dot} />
        <span className={styles.dot} />
        <span className={styles.dot} />
      </div>
      <div className={cx(styles.bubble, styles.bubbleIn)}>
        {tx(
          locale,
          "Buka di jam makan siang dan tawarkan paket hemat.",
          "Open at lunch and offer value bundles.",
        )}
      </div>
      <div className={styles.checks}>
        {PERMIT_CHECKS.map((permit) => (
          <div key={permit} className={styles.checkRow}>
            <span className={styles.checkMark}>
              <svg viewBox="0 0 12 12" className="h-2.5 w-2.5" fill="none">
                <path
                  d="M2.5 6.5 5 9l4.5-5"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <span>{permit}</span>
          </div>
        ))}
      </div>
      <div className={styles.progressTrack}>
        <div className={styles.progressFill} />
      </div>
    </div>
  );
}

function VisualReport() {
  const { locale } = useLocale();

  return (
    <div className={styles.reportWrap}>
      <div className={styles.doc}>
        <div className={styles.docHead} />
        <div className={styles.section}>
          <span className={styles.docLine} style={{ width: "90%" }} />
          <span className={styles.docLine} style={{ width: "74%" }} />
        </div>
        <div className={styles.section}>
          <span className={styles.docLine} style={{ width: "82%" }} />
          <span className={styles.docLine} style={{ width: "60%" }} />
        </div>
        <div className={styles.section}>
          <span className={styles.docLine} style={{ width: "88%" }} />
          <span className={styles.docLine} style={{ width: "52%" }} />
        </div>
      </div>
      <div className={styles.reportRight}>
        <div className={styles.pdfBtn}>
          <span className={styles.pdfFill} />
          <span className={styles.pdfLabel}>{tx(locale, "Unduh PDF", "Download PDF")}</span>
        </div>
        <span className={styles.fileChip}>
          {tx(locale, "rencana-bisnis.pdf", "business-plan.pdf")}
        </span>
      </div>
    </div>
  );
}

function VisualSteps() {
  const { locale } = useLocale();

  return (
    <div className={styles.steps}>
      {STEPS.map((step, i) => (
        <div key={step.id} className={styles.step}>
          <span className={styles.stepNum}>{i + 1}</span>
          <span>{tx(locale, step.id, step.en)}</span>
        </div>
      ))}
    </div>
  );
}

const VISUALS: Record<Feature["id"], () => ReactNode> = {
  map: VisualMap,
  score: VisualScore,
  bep: VisualBep,
  ai: VisualAi,
  report: VisualReport,
};

function FeatureCard({
  icon: Icon,
  title,
  desc,
  active,
  children,
  footer,
}: {
  icon: LucideIcon;
  title: string;
  desc: string;
  active: boolean;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const { locale } = useLocale();
  const [userPaused, setUserPaused] = useState(false);
  const paused = userPaused || !active;

  return (
    <article className="mercury-card overflow-hidden rounded-2xl p-2.5">
      <div className={cx(styles.stage, paused && styles.paused)}>
        <div className={styles.canvas} aria-hidden="true">
          {children}
        </div>
        <button
          type="button"
          onClick={() => setUserPaused((value) => !value)}
          className={styles.pauseBtn}
          aria-label={
            userPaused
              ? tx(locale, "Putar animasi", "Play animation")
              : tx(locale, "Jeda animasi", "Pause animation")
          }
        >
          {userPaused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
        </button>
      </div>
      <div className="px-1.5 pb-1 pt-3">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent/20 text-accent-soft">
            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          <h3 className="text-sm font-medium text-strong">{title}</h3>
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-muted">{desc}</p>
        {footer}
      </div>
    </article>
  );
}

export function FeatureShowcase({ isAuthenticated }: { isAuthenticated: boolean }) {
  const { locale } = useLocale();
  const gridRef = useRef<HTMLDivElement | null>(null);
  const [active, setActive] = useState(false);

  useEffect(() => {
    const el = gridRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => setActive(Boolean(entries[0]?.isIntersecting)),
      { threshold: 0.05 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={gridRef} className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {FEATURES.map((feature) => {
        const Visual = VISUALS[feature.id];
        return (
          <FeatureCard
            key={feature.id}
            icon={feature.icon}
            title={tx(locale, feature.titleId, feature.titleEn)}
            desc={tx(locale, feature.descId, feature.descEn)}
            active={active}
          >
            <Visual />
          </FeatureCard>
        );
      })}

      <FeatureCard
        icon={ClipboardCheck}
        title={tx(locale, "Alur Cepat 3 Langkah", "3-Step Quick Flow")}
        desc={tx(
          locale,
          "Dari ide ke laporan siap pakai dalam tiga langkah singkat.",
          "From idea to ready-to-use report in three short steps.",
        )}
        active={active}
        footer={
          <Link
            href={isAuthenticated ? "/dashboard" : "/daftar"}
            prefetch={false}
            className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-accent-soft hover:text-strong"
          >
            <span>
              {isAuthenticated
                ? tx(locale, "Lanjut ke Dashboard", "Continue to Dashboard")
                : tx(locale, "Coba Sekarang", "Try It Now")}
            </span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        }
      >
        <VisualSteps />
      </FeatureCard>
    </div>
  );
}
