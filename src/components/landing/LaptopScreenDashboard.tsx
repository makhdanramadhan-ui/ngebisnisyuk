"use client";

import {
  ArrowUpRight,
  BarChart3,
  ClipboardList,
  Columns2,
  MapPin,
  Shield,
  Sparkles,
  Store,
  Sun,
} from "lucide-react";
import { tx, useLocale } from "@/lib/client/locale";

const PLAN_CHIPS = [
  { id: "Kafe · Bogor (Offline)", en: "Cafe · Bogor (Offline)", active: true },
  { id: "Kopi Susu · Shopee", en: "Milk Coffee · Shopee", active: false },
  { id: "Laundry · Bandung", en: "Laundry · Bandung", active: false },
  { id: "Kuliner · Tebet", en: "Food · Tebet", active: false },
] as const;

const CATEGORY_SCORES = [
  { id: "Kafe & Kopi", en: "Cafe & Coffee", score: 78, color: "var(--accent)" },
  { id: "Laundry", en: "Laundry", score: 72, color: "var(--success)" },
  { id: "Kuliner", en: "Food", score: 68, color: "var(--warning)" },
  { id: "Barbershop", en: "Barbershop", score: 64, color: "var(--info)" },
  { id: "Fotokopi", en: "Print Shop", score: 58, color: "var(--accent-soft)" },
  { id: "Minimarket", en: "Minimarket", score: 46, color: "var(--danger)" },
] as const;

const RADAR_AXES = [
  { id: "Kampus", en: "Campus", value: 92, x: 100, y: 14 },
  { id: "Kantor", en: "Offices", value: 85, x: 178, y: 55 },
  { id: "Transit", en: "Transit", value: 68, x: 178, y: 122 },
  { id: "Hunian", en: "Housing", value: 74, x: 100, y: 162 },
  { id: "Sekolah", en: "Schools", value: 52, x: 22, y: 122 },
  { id: "Faskes", en: "Healthcare", value: 44, x: 22, y: 55 },
] as const;

const DONUT_SEGMENTS = [
  { id: "Kuliner", en: "Food", pct: 38, color: "var(--warning)" },
  { id: "Kafe", en: "Cafe", pct: 24, color: "var(--accent)" },
  { id: "Laundry", en: "Laundry", pct: 22, color: "var(--success)" },
  { id: "Retail", en: "Retail", pct: 16, color: "var(--info)" },
] as const;

const SENSITIVITY = [
  { id: "15/hari", en: "15/day", omzet: 54, biaya: 46, laba: 12 },
  { id: "25/hari", en: "25/day", omzet: 78, biaya: 58, laba: 26 },
  { id: "40/hari", en: "40/day", omzet: 94, biaya: 70, laba: 34 },
] as const;

const READINESS = [
  { id: "Permintaan Area", en: "Area Demand", pct: 88, color: "var(--success)" },
  { id: "Efisiensi BEP & Margin", en: "BEP & Margin Efficiency", pct: 80, color: "var(--accent)" },
  { id: "Kesiapan Izin", en: "Permit Readiness", pct: 75, color: "var(--info)" },
  { id: "Ruang Aman Persaingan", en: "Competition Headroom", pct: 62, color: "var(--warning)" },
] as const;

const MAP_DOTS = [
  { x: 30, y: 26, tone: "bg-success" },
  { x: 42, y: 18, tone: "bg-accent-soft" },
  { x: 62, y: 24, tone: "bg-success" },
  { x: 74, y: 34, tone: "bg-accent-soft" },
  { x: 26, y: 44, tone: "bg-accent-soft" },
  { x: 48, y: 40, tone: "bg-warning" },
  { x: 66, y: 48, tone: "bg-success" },
  { x: 82, y: 52, tone: "bg-accent-soft" },
  { x: 36, y: 62, tone: "bg-accent-soft" },
  { x: 56, y: 66, tone: "bg-warning" },
  { x: 72, y: 70, tone: "bg-success" },
  { x: 44, y: 78, tone: "bg-accent-soft" },
  { x: 62, y: 82, tone: "bg-accent-soft" },
  { x: 24, y: 72, tone: "bg-success" },
  { x: 80, y: 76, tone: "bg-accent-soft" },
  { x: 52, y: 86, tone: "bg-warning" },
] as const;

const CHIP = "rounded-full border border-line/10 bg-raised/70 px-2 py-0.5 text-[10px] text-muted";
const CARD =
  "flex min-h-0 flex-col overflow-hidden rounded-2xl border border-line/10 bg-surface p-3.5";
const CARD_TITLE = "truncate text-[12px] font-semibold leading-tight text-strong sm:text-[13px]";
const CARD_SUB = "mt-0.5 truncate text-[10px] leading-tight text-muted";

function CardHeader({
  title,
  subtitle,
  badge,
  badgeTone = "neutral",
}: {
  title: string;
  subtitle: string;
  badge?: string;
  badgeTone?: "neutral" | "success" | "accent";
}) {
  const badgeClass =
    badgeTone === "success"
      ? "border-success/25 bg-success/12 text-success"
      : badgeTone === "accent"
        ? "border-accent/30 bg-accent/15 text-accent-soft"
        : "border-line/12 bg-raised text-muted";

  return (
    <div className="flex items-start justify-between gap-2">
      <div className="min-w-0">
        <p className={CARD_TITLE}>{title}</p>
        <p className={CARD_SUB}>{subtitle}</p>
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        {badge ? (
          <span
            className={`hidden rounded-full border px-2 py-0.5 text-[9px] font-medium sm:inline ${badgeClass}`}
          >
            {badge}
          </span>
        ) : null}
        <ArrowUpRight className="hidden h-3 w-3 text-faint sm:block" aria-hidden="true" />
      </div>
    </div>
  );
}

function ConicDonut() {
  const stops = DONUT_SEGMENTS.reduce<{ parts: string[]; acc: number }>(
    (state, segment) => {
      const start = state.acc;
      const end = start + segment.pct;
      state.parts.push(`${segment.color} ${start}% ${end}%`);
      state.acc = end;
      return state;
    },
    { parts: [], acc: 0 },
  ).parts.join(", ");

  return (
    <div
      className="grid aspect-square h-full max-h-[118px] w-auto place-items-center rounded-full"
      style={{ background: `conic-gradient(${stops})` }}
    >
      <div className="grid aspect-square h-[72%] place-items-center rounded-full bg-surface text-center">
        <span className="text-[20px] font-semibold leading-none text-strong">58</span>
        <span className="text-[8px] uppercase tracking-[0.08em] text-muted">Total POI</span>
      </div>
    </div>
  );
}

const SIDEBAR_NAV = [
  { icon: MapPin, active: false },
  { icon: BarChart3, active: false },
  { icon: ClipboardList, active: false },
  { icon: Shield, active: false },
] as const;

export function LaptopScreenDashboard() {
  const { locale } = useLocale();

  const radarPolygon = [
    [100, 88 - 58 * 0.92],
    [100 + 58 * 0.85 * 0.866, 88 - 58 * 0.85 * 0.5],
    [100 + 58 * 0.68 * 0.866, 88 + 58 * 0.68 * 0.5],
    [100, 88 + 58 * 0.74],
    [100 - 58 * 0.52 * 0.866, 88 + 58 * 0.52 * 0.5],
    [100 - 58 * 0.44 * 0.866, 88 - 58 * 0.44 * 0.5],
  ]
    .map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`)
    .join(" ");

  const radarGrid = [1, 0.66, 0.33].map((scale) =>
    [
      [100, 88 - 58 * scale],
      [100 + 58 * scale * 0.866, 88 - 58 * scale * 0.5],
      [100 + 58 * scale * 0.866, 88 + 58 * scale * 0.5],
      [100, 88 + 58 * scale],
      [100 - 58 * scale * 0.866, 88 + 58 * scale * 0.5],
      [100 - 58 * scale * 0.866, 88 - 58 * scale * 0.5],
    ]
      .map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`)
      .join(" "),
  );

  return (
    <div className="flex h-full w-full bg-canvas text-body">
      <aside className="hidden w-[86px] shrink-0 flex-col items-center gap-3 border-r border-line/10 py-4 sm:flex">
        <span className="grid h-9 w-9 place-items-center rounded-full bg-accent text-[15px] font-semibold text-white">
          N
        </span>
        <div className="mt-3 flex flex-col items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-accent text-white">
            <Store className="h-4 w-4" aria-hidden="true" />
          </span>
          {SIDEBAR_NAV.map((item, index) => (
            <span key={index} className="grid h-9 w-9 place-items-center rounded-xl text-muted">
              <item.icon className="h-4 w-4" aria-hidden="true" />
            </span>
          ))}
        </div>
        <div className="mt-auto flex flex-col items-center gap-3">
          <span className="grid h-8 w-8 place-items-center rounded-full bg-raised text-[11px] font-medium text-body">
            BS
          </span>
          <Sun className="h-4 w-4 text-muted" aria-hidden="true" />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-[72px] shrink-0 items-center justify-between gap-3 border-b border-line/10 px-5">
          <div className="flex min-w-0 items-center gap-4">
            <span className="inline-flex shrink-0 items-center gap-1.5 text-[12px] font-medium text-strong">
              <Store className="h-4 w-4 text-muted" aria-hidden="true" />
              {tx(locale, "Kafe & Kopi", "Cafe & Coffee")}
            </span>
            <span className="hidden items-center gap-1.5 text-[11px] text-muted md:inline-flex">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              {tx(locale, "Radius 1,0 km · Bogor Tengah", "Radius 1.0 km · Bogor Tengah")}
            </span>
            <span className="hidden items-center gap-1.5 text-[11px] text-muted lg:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-success" aria-hidden="true" />
              28 POI · {tx(locale, "Akurasi Tinggi", "High Accuracy")}
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <span className="hidden h-8 w-8 place-items-center rounded-lg border border-line/12 bg-raised text-muted sm:grid">
              <Columns2 className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="hidden rounded-full border border-success/25 bg-success/10 px-2.5 py-1 text-[10px] text-success sm:inline">
              {tx(locale, "Tersimpan", "Saved")}
            </span>
            <span className="hidden rounded-full border border-line/12 bg-raised px-2.5 py-1 text-[10px] text-body sm:inline">
              {tx(locale, "Bagikan Link", "Share Link")}
            </span>
            <span className="rounded-full bg-accent px-3 py-1 text-[10px] font-medium text-white">
              {tx(locale, "Unduh PDF", "Download PDF")}
            </span>
            <span className="hidden text-[10px] text-muted xl:inline">
              {tx(locale, "Contoh tampilan", "Sample view")}
            </span>
            <span className="hidden text-[10px] tabular-nums text-muted lg:inline">12:45 WIB</span>
          </div>
        </header>

        <div className="flex min-h-0 flex-1 flex-col gap-3 px-5 py-4">
          <div className="shrink-0">
            <p className="text-[22px] font-semibold tracking-[-0.02em] text-strong sm:text-[26px]">
              {tx(locale, "Halo Budi,", "Hello Budi,")}
            </p>
            <p className="mt-0.5 text-[13px] text-muted">
              {tx(
                locale,
                "Ringkasan analitik rencana kafe Anda.",
                "Analytics summary for your cafe plan.",
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-accent text-[16px] font-medium text-white">
                +
              </span>
              {PLAN_CHIPS.map((chip) => (
                <span
                  key={chip.id}
                  className={
                    chip.active
                      ? "inline-flex items-center gap-1.5 rounded-full border border-accent/45 bg-accent/12 px-3 py-1.5 text-[10px] font-medium text-accent-soft"
                      : "inline-flex items-center gap-1.5 rounded-full border border-line/10 bg-surface px-3 py-1.5 text-[10px] text-muted"
                  }
                >
                  {chip.active ? (
                    <span className="h-1.5 w-1.5 rounded-full bg-success" aria-hidden="true" />
                  ) : null}
                  {tx(locale, chip.id, chip.en)}
                </span>
              ))}
            </div>
            <div className="flex shrink-0 items-center gap-3">
              <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-strong">
                {tx(locale, "Analitik Mendalam & Komposisi", "Deep Analytics & Composition")}
              </h2>
              <span className={CHIP}>
                <span className="hidden lg:inline">
                  {tx(locale, "8 Grafik Aktif", "8 Active Charts")}
                </span>
                <span className="lg:hidden">{tx(locale, "4 Grafik Aktif", "4 Active Charts")}</span>
              </span>
            </div>
          </div>

          <div className="grid min-h-0 flex-1 grid-cols-2 grid-rows-2 gap-3 lg:grid-cols-4 lg:grid-rows-2">
            {/* Skor Peluang Lokasi */}
            <article className={`${CARD} border-accent/40`}>
              <CardHeader
                title={tx(locale, "Skor Peluang Lokasi", "Location Opportunity Score")}
                subtitle={tx(locale, "Kafe & Kopi · Bogor Tengah", "Cafe & Coffee · Bogor Tengah")}
                badge="Top #1"
                badgeTone="accent"
              />
              <div className="mt-1 flex min-h-0 flex-1 items-center justify-center overflow-hidden">
                <svg
                  viewBox="0 0 120 76"
                  preserveAspectRatio="xMidYMid meet"
                  className="h-full w-full"
                  aria-hidden="true"
                >
                  <path
                    d="M10 64 A50 50 0 0 1 110 64"
                    fill="none"
                    stroke="var(--chart-track)"
                    strokeWidth="9"
                    strokeLinecap="round"
                    pathLength={100}
                  />
                  <path
                    d="M10 64 A50 50 0 0 1 110 64"
                    fill="none"
                    stroke="var(--accent)"
                    strokeWidth="9"
                    strokeLinecap="round"
                    pathLength={100}
                    strokeDasharray="78 100"
                  />
                  <circle
                    cx="98.5"
                    cy="32.1"
                    r="4.5"
                    fill="var(--success)"
                    stroke="var(--surface)"
                    strokeWidth="2"
                  />
                  <text
                    x="60"
                    y="47"
                    textAnchor="middle"
                    fill="var(--strong)"
                    fontSize="25"
                    fontWeight="600"
                  >
                    78
                  </text>
                  <text x="78" y="47" textAnchor="start" fill="var(--muted)" fontSize="8">
                    /100
                  </text>
                  <rect
                    x="46"
                    y="52"
                    width="28"
                    height="10"
                    rx="5"
                    fill="var(--success)"
                    fillOpacity="0.16"
                  />
                  <text
                    x="60"
                    y="59.4"
                    textAnchor="middle"
                    fill="var(--success)"
                    fontSize="6.4"
                    fontWeight="600"
                  >
                    {tx(locale, "Layak", "Viable")}
                  </text>
                </svg>
              </div>
              <div className="mt-1 hidden shrink-0 rounded-lg border border-line/10 bg-raised/40 px-2 py-1.5 sm:block">
                <p className="text-[9px] text-muted">
                  {tx(locale, "Skor per Radius Jangkauan", "Score per Reach Radius")}
                </p>
                <div className="mt-1 grid grid-cols-3 gap-2">
                  {[
                    { label: "0,5 km", value: 71, height: 12 },
                    { label: "1,0 km", value: 78, height: 18 },
                    { label: "2,0 km", value: 66, height: 10 },
                  ].map((item) => (
                    <div key={item.label} className="text-center">
                      <p className="text-[10px] font-semibold tabular-nums leading-none text-strong">
                        {item.value}
                      </p>
                      <span
                        className="mx-auto mt-1 block w-8 rounded-sm bg-accent"
                        style={{ height: `${item.height}px` }}
                      />
                      <p className="mt-1 text-[8px] leading-none text-muted">{item.label}</p>
                    </div>
                  ))}
                </div>
              </div>
            </article>

            {/* Peringkat Skor Kategori */}
            <article className={CARD}>
              <CardHeader
                title={tx(locale, "Peringkat Skor Kategori", "Category Score Ranking")}
                subtitle={tx(locale, "Skor deterministik 0-100", "Deterministic 0-100 score")}
                badge="6 Kategori"
              />
              <div className="mt-2 flex min-h-0 flex-1 flex-col justify-start gap-1.5 sm:gap-2">
                {CATEGORY_SCORES.map((item) => (
                  <div key={item.id} className="flex items-center gap-2">
                    <span className="w-[62px] shrink-0 truncate text-[10px] text-body sm:text-[11px]">
                      {tx(locale, item.id, item.en)}
                    </span>
                    <span className="h-3 flex-1 overflow-hidden rounded-full bg-raised sm:h-3.5">
                      <span
                        className="block h-full rounded-full"
                        style={{ width: `${item.score}%`, background: item.color }}
                      />
                    </span>
                    <span className="w-6 shrink-0 text-right text-[10px] font-semibold tabular-nums text-strong sm:text-[11px]">
                      {item.score}
                    </span>
                  </div>
                ))}
              </div>
            </article>

            {/* Radar Pendorong Permintaan */}
            <article className={`${CARD} hidden lg:flex`}>
              <CardHeader
                title={tx(locale, "Radar Pendorong Permintaan", "Demand Driver Radar")}
                subtitle={tx(
                  locale,
                  "6 faktor area · Kontribusi +13,0 poin",
                  "6 area factors · +13.0 point contribution",
                )}
              />
              <div className="relative mt-1 min-h-0 flex-1">
                <svg viewBox="0 0 200 176" className="h-full w-full" aria-hidden="true">
                  {radarGrid.map((points) => (
                    <polygon
                      key={points}
                      points={points}
                      fill="none"
                      stroke="var(--line)"
                      strokeOpacity="0.12"
                    />
                  ))}
                  {RADAR_AXES.map((axis) => (
                    <line
                      key={axis.id}
                      x1="100"
                      y1="88"
                      x2={100 + (axis.x - 100) * 0.78}
                      y2={88 + (axis.y - 88) * 0.78}
                      stroke="var(--line)"
                      strokeOpacity="0.14"
                    />
                  ))}
                  <polygon
                    points={radarPolygon}
                    fill="color-mix(in oklab, var(--accent) 24%, transparent)"
                    stroke="var(--accent-soft)"
                    strokeWidth="1.5"
                  />
                  {RADAR_AXES.map((axis) => (
                    <text
                      key={`${axis.id}-label`}
                      x={axis.x}
                      y={axis.y}
                      textAnchor="middle"
                      fill="var(--muted)"
                      fontSize="8"
                    >
                      {tx(locale, axis.id, axis.en)} {axis.value}
                    </text>
                  ))}
                </svg>
              </div>
              <p className="mt-1 shrink-0 text-[10px] text-muted">
                {tx(
                  locale,
                  "Skor gabungan 82 · Permintaan tinggi",
                  "Composite score 82 · High demand",
                )}
              </p>
            </article>

            {/* Distribusi Porsi Pasar */}
            <article className={CARD}>
              <CardHeader
                title={tx(locale, "Distribusi Porsi Pasar POI", "POI Market Share")}
                subtitle={tx(locale, "58 usaha dalam radius 1,0 km", "58 businesses within 1.0 km")}
              />
              <div className="mt-2 flex min-h-0 flex-1 items-center justify-center gap-5">
                <ConicDonut />
                <ul className="hidden min-w-0 flex-1 space-y-3 sm:block">
                  {DONUT_SEGMENTS.map((segment) => (
                    <li key={segment.id} className="flex items-center gap-2 text-[11px]">
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ background: segment.color }}
                      />
                      <span className="w-14 shrink-0 truncate text-body">
                        {tx(locale, segment.id, segment.en)}
                      </span>
                      <span className="ml-auto font-semibold tabular-nums text-strong">
                        {segment.pct}%
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </article>

            {/* Kurva Arus Kas & BEP */}
            <article className={`${CARD} hidden lg:flex`}>
              <CardHeader
                title={tx(locale, "Kurva Arus Kas & BEP 12 Bln", "12-Mo Cashflow & BEP Curve")}
                subtitle={tx(
                  locale,
                  "Modal Rp 15 jt · Laba +Rp 4,8 jt/bln",
                  "Capital Rp 15M · Profit +Rp 4.8M/mo",
                )}
                badge="BEP 3,1 bln"
                badgeTone="success"
              />
              <div className="relative mt-2 min-h-0 flex-1">
                <svg
                  viewBox="0 0 300 168"
                  preserveAspectRatio="none"
                  className="h-full w-full"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient id="laptopCashflowFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.32" />
                      <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  {[
                    { y: 24, label: "+40jt" },
                    { y: 66, label: "+20jt" },
                    { y: 108, label: "Rp 0" },
                    { y: 150, label: "-15jt" },
                  ].map((row) => (
                    <g key={row.y}>
                      <line
                        x1="34"
                        y1={row.y}
                        x2="292"
                        y2={row.y}
                        stroke="var(--line)"
                        strokeOpacity={row.y === 108 ? "0.24" : "0.12"}
                      />
                      <text x="2" y={row.y + 3} fill="var(--muted)" fontSize="8">
                        {row.label}
                      </text>
                    </g>
                  ))}
                  <path
                    d="M34 150 L76 143 L118 134 L160 122 L202 106 L244 88 L286 68 L286 156 L34 156 Z"
                    fill="url(#laptopCashflowFill)"
                  />
                  <path
                    d="M34 150 L76 143 L118 134 L160 122 L202 106 L244 88 L286 68"
                    fill="none"
                    stroke="var(--success)"
                    strokeWidth="2"
                  />
                  <path
                    d="M34 152 L76 149 L118 145 L160 140 L202 134 L244 126 L286 116"
                    fill="none"
                    stroke="var(--muted)"
                    strokeWidth="1.4"
                    strokeDasharray="3 3"
                    strokeOpacity="0.7"
                  />
                  <circle
                    cx="118"
                    cy="134"
                    r="3.5"
                    fill="var(--surface)"
                    stroke="var(--success)"
                    strokeWidth="2"
                  />
                  <line
                    x1="118"
                    y1="134"
                    x2="118"
                    y2="156"
                    stroke="var(--success)"
                    strokeOpacity="0.35"
                  />
                </svg>
                <span className="absolute left-[30%] top-3 rounded-full bg-raised px-2 py-0.5 text-[9px] text-body">
                  {tx(locale, "Impas 3,1 bln", "Break even 3.1 mo")}
                </span>
              </div>
              <div className="mt-1 flex shrink-0 justify-between pl-[34px] pr-2 text-[8px] text-muted">
                <span>B0</span>
                <span>B3</span>
                <span>B6</span>
                <span>B9</span>
                <span>B12</span>
              </div>
              <div className="mt-1.5 flex shrink-0 flex-wrap items-center gap-3 text-[10px] text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-success" />
                  {tx(locale, "Target 25 cup/hari", "Target 25 cups/day")}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-px w-3 bg-muted" />
                  {tx(locale, "Pesimis 15 cup/hari", "Pessimistic 15 cups/day")}
                </span>
              </div>
            </article>

            {/* Peta Sebaran Radius */}
            <article className={`${CARD} hidden lg:flex`}>
              <CardHeader
                title={tx(locale, "Peta Sebaran Radius 1 km", "Radius Distribution Map 1 km")}
                subtitle={tx(
                  locale,
                  "14 kompetitor · Kepadatan 4,5/km²",
                  "14 competitors · 4.5/km² density",
                )}
              />
              <div className="relative mt-2 min-h-0 flex-1 overflow-hidden rounded-xl border border-line/10 bg-surface-2">
                <div
                  className="absolute inset-0"
                  style={{
                    backgroundImage:
                      "linear-gradient(to right, color-mix(in oklab, var(--line) 10%, transparent) 1px, transparent 1px), linear-gradient(to bottom, color-mix(in oklab, var(--line) 10%, transparent) 1px, transparent 1px)",
                    backgroundSize: "22px 22px",
                  }}
                />
                <div className="absolute left-1/2 top-1/2 aspect-square w-[74%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-accent-soft/35" />
                <div className="absolute left-1/2 top-1/2 aspect-square w-[42%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-accent-soft/25" />
                {MAP_DOTS.map((dot) => (
                  <span
                    key={`${dot.x}-${dot.y}`}
                    className={`absolute h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full ${dot.tone}`}
                    style={{ left: `${dot.x}%`, top: `${dot.y}%` }}
                  />
                ))}
                <span className="absolute left-1/2 top-1/2 grid h-5 w-5 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-accent text-white">
                  <MapPin className="h-3 w-3" aria-hidden="true" />
                </span>
                <span className="absolute left-2 top-2 rounded-full bg-black/35 px-2 py-0.5 text-[9px] text-white/85">
                  0,5 · 1,0 km
                </span>
                <div className="absolute inset-x-2 bottom-2 flex flex-wrap gap-x-3 gap-y-1 rounded-lg bg-black/35 px-2 py-1.5 text-[9px] text-white/85">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-accent-soft" /> 11 OSM
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-warning" /> 3 Manual
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-success" /> 4 Pendukung
                  </span>
                </div>
              </div>
            </article>

            {/* Sensitivitas Omzet vs Biaya */}
            <article className={`${CARD} hidden lg:flex`}>
              <CardHeader
                title={tx(locale, "Sensitivitas Omzet vs Biaya", "Revenue vs Cost Sensitivity")}
                subtitle={tx(
                  locale,
                  "Proyeksi bulanan 3 skenario penjualan",
                  "Monthly projection for 3 sales scenarios",
                )}
              />
              <div className="mt-2 flex min-h-0 flex-1 gap-2">
                <div className="flex shrink-0 flex-col justify-between pb-1 text-[8px] text-muted">
                  <span>24jt</span>
                  <span>16jt</span>
                  <span>8jt</span>
                  <span>0</span>
                </div>
                <div className="flex min-w-0 flex-1 items-end justify-around gap-3 border-b border-line/10 pb-1">
                  {SENSITIVITY.map((group, index) => (
                    <div
                      key={group.id}
                      className="relative flex h-full flex-1 items-end justify-center gap-1.5"
                    >
                      {index === 1 ? (
                        <span className="absolute -top-0.5 left-1/2 -translate-x-1/2 rounded bg-raised px-1.5 text-[9px] text-success">
                          +4,8 jt
                        </span>
                      ) : null}
                      <span
                        className="w-3 rounded-t-sm bg-accent"
                        style={{ height: `${group.omzet}%` }}
                      />
                      <span
                        className="w-3 rounded-t-sm bg-warning"
                        style={{ height: `${group.biaya}%` }}
                      />
                      <span
                        className="w-3 rounded-t-sm bg-success"
                        style={{ height: `${group.laba}%` }}
                      />
                    </div>
                  ))}
                </div>
              </div>
              <div className="mt-1 flex shrink-0 justify-around pl-6 text-[9px] text-muted">
                {SENSITIVITY.map((group) => (
                  <span key={group.id}>{tx(locale, group.id, group.en)}</span>
                ))}
              </div>
              <div className="mt-1.5 flex shrink-0 flex-wrap items-center gap-2.5 text-[10px] text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-accent" />
                  {tx(locale, "Omzet", "Revenue")}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-warning" />
                  {tx(locale, "Biaya", "Costs")}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-success" />
                  {tx(locale, "Laba Bersih", "Net Profit")}
                </span>
              </div>
            </article>

            {/* Indeks Kesiapan & AI */}
            <article className={CARD}>
              <CardHeader
                title={tx(locale, "Indeks Kesiapan & Evaluasi AI", "Readiness Index & AI Review")}
                subtitle={tx(
                  locale,
                  "Grafik peluru vs target kelayakan & AI",
                  "Bullet chart vs viability target and AI",
                )}
              />
              <div className="mt-1.5 flex min-h-0 flex-1 flex-col justify-start gap-1.5">
                {READINESS.map((item) => (
                  <div key={item.id}>
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="truncate text-body">{tx(locale, item.id, item.en)}</span>
                      <span className="font-semibold tabular-nums text-strong">{item.pct}%</span>
                    </div>
                    <span className="mt-0.5 block h-1.5 overflow-hidden rounded-full bg-raised">
                      <span
                        className="block h-full rounded-full"
                        style={{ width: `${item.pct}%`, background: item.color }}
                      />
                    </span>
                  </div>
                ))}
              </div>
              <div className="mt-1.5 hidden shrink-0 items-center gap-1.5 rounded-lg border border-line/10 bg-raised px-2 py-1.5 text-[9px] text-body sm:flex">
                <Sparkles className="h-3.5 w-3.5 shrink-0 text-accent-soft" aria-hidden="true" />
                <span>
                  {tx(
                    locale,
                    "AI: Paket pagi Rp 18 rb & lengkapi SLHS.",
                    "AI: Rp 18K breakfast bundle & complete SLHS.",
                  )}
                </span>
              </div>
            </article>
          </div>
        </div>
      </div>
    </div>
  );
}
