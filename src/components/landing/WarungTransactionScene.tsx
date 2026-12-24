"use client";

import { BadgeCheck, MapPin, Store, TrendingUp } from "lucide-react";
import Image from "next/image";
import { type CSSProperties, useEffect, useRef, useState } from "react";
import { tx, useLocale } from "@/lib/client/locale";

const STATS = [
  {
    icon: TrendingUp,
    labelId: "Skor peluang",
    labelEn: "Opportunity score",
    valueId: "82",
    valueEn: "82",
    tone: "text-success",
  },
  {
    icon: Store,
    labelId: "Kompetitor 1 km",
    labelEn: "Competitors within 1 km",
    valueId: "6",
    valueEn: "6",
    tone: "text-[#ffb4c0]",
  },
  {
    icon: MapPin,
    labelId: "Balik modal",
    labelEn: "Payback",
    valueId: "± 14 bln",
    valueEn: "± 14 mo",
    tone: "text-[#c9cfff]",
  },
] as const;

const CASHIER = { width: 271, height: 264 };

const ORDERS = [
  "Rp 32.000 · Nasi rendang",
  "Rp 25.000 · Ayam goreng + es teh",
  "Rp 38.000 · Nasi rames 2 porsi",
  "Rp 18.000 · Soto ayam",
  "Rp 27.000 · Gado-gado + es jeruk",
] as const;

function CashierSprite({ pose }: { pose: "idle" | "hand" | "wave" }) {
  return (
    <Image
      src={`/images/warung/cashier-${pose}.webp`}
      alt=""
      width={CASHIER.width}
      height={CASHIER.height}
      sizes="(min-width: 1024px) 12vw, 30vw"
      className={`warung-sprite warung-cashier-${pose}`}
    />
  );
}

function Frame({ pose }: { pose: string }) {
  return <span className="warung-frame" data-pose={pose} />;
}

function Customer({ index }: { index: number }) {
  const style = {
    "--i": index,
    "--sprite": `url(/images/warung/queue-${index + 1}.webp)`,
  } as CSSProperties;

  return (
    <>
      <div className="warung-queue" style={style}>
        <div className="warung-walking">
          <Frame pose="walk-1" />
          <Frame pose="walk-2" />
        </div>
        <Frame pose="idle" />
        <Frame pose="scan" />
        <Frame pose="bag" />
      </div>
      <div className="warung-leave" style={style}>
        <Frame pose="walk-bag-1" />
        <Frame pose="walk-bag-2" />
      </div>
    </>
  );
}

function useInView<T extends Element>() {
  const ref = useRef<T>(null);
  const [state, setState] = useState({ inView: false, seen: false });

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        const visible = entry.isIntersecting;
        setState((previous) => ({
          inView: visible,
          seen: previous.seen || visible,
        }));
      },
      { rootMargin: "240px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return [ref, state.inView, state.seen] as const;
}

export function WarungTransactionScene() {
  const { locale } = useLocale();
  const [ref, inView, hasRendered] = useInView<HTMLElement>();

  return (
    <figure
      ref={ref}
      data-active={inView || undefined}
      className="warung-scene relative aspect-[4/5] w-full overflow-hidden rounded-3xl border border-line/10 bg-[#2a2140] shadow-[0_30px_80px_-40px_rgba(0,0,0,0.7)]"
    >
      <Image
        src="/images/warung/bg.webp"
        alt={tx(
          locale,
          "Ilustrasi antrean pembeli di warung makan yang bergantian membayar dengan QRIS lalu menerima pesanan dari kasir",
          "Illustration of customers queuing at a food stall, paying with QRIS and receiving their orders from the cashier",
        )}
        fill
        sizes="(min-width: 1024px) 40vw, 100vw"
        className="object-cover"
      />
      <div aria-hidden="true">
        {hasRendered ? (
          <>
            <span className="warung-glow left-[15.4%] top-[16.4%]" />
            <span className="warung-glow left-[73.7%] top-[10.2%]" />

            <div className="warung-cashier">
              <CashierSprite pose="idle" />
              <CashierSprite pose="hand" />
              <CashierSprite pose="wave" />
            </div>

            <Image
              src="/images/warung/counter.webp"
              alt=""
              width={599}
              height={328}
              sizes="(min-width: 1024px) 24vw, 60vw"
              className="absolute left-[41.5%] top-[48.98%] w-[58.5%]"
            />

            {ORDERS.map((order, index) => (
              <Customer key={order} index={index} />
            ))}

            <span className="warung-ping" />
            <span className="warung-ping" />
          </>
        ) : null}
      </div>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(18,16,34,0.4)_0%,rgba(18,16,34,0)_22%,rgba(18,16,34,0)_70%,rgba(18,16,34,0.85)_100%)]"
      />

      <span className="absolute left-4 top-4 inline-flex items-center gap-2 rounded-full border border-white/20 bg-black/35 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-md">
        <span className="h-2 w-2 rounded-full bg-success" />
        Warung Makan · Bogor Tengah
      </span>

      {ORDERS.map((order, index) => (
        <p
          key={order}
          aria-hidden="true"
          style={{ "--i": index } as CSSProperties}
          className="warung-toast absolute right-4 top-14 inline-flex items-center gap-2 rounded-2xl border border-white/20 bg-[#16132a]/80 px-3 py-2 text-xs text-white shadow-[0_12px_30px_-12px_rgba(0,0,0,0.6)] backdrop-blur-md"
        >
          <BadgeCheck className="h-4 w-4 text-success" aria-hidden="true" />
          <span>
            <span className="block font-medium">
              {tx(locale, "Pembayaran QRIS diterima", "QRIS payment received")}
            </span>
            <span className="block text-white/70">{order}</span>
          </span>
        </p>
      ))}

      <figcaption className="absolute inset-x-4 bottom-4 grid grid-cols-3 gap-2 rounded-2xl border border-white/15 bg-black/40 p-3 text-white backdrop-blur-md">
        {STATS.map(({ icon: Icon, labelId, labelEn, valueId, valueEn, tone }) => (
          <div key={labelId} className="min-w-0">
            <p className="flex items-center gap-1 truncate text-[11px] text-white/70">
              <Icon className={`h-3.5 w-3.5 shrink-0 ${tone}`} aria-hidden="true" />
              {tx(locale, labelId, labelEn)}
            </p>
            <p className="mt-0.5 text-lg font-medium leading-tight">
              {tx(locale, valueId, valueEn)}
            </p>
          </div>
        ))}
      </figcaption>
    </figure>
  );
}
