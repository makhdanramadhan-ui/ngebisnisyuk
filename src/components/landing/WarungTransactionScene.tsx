"use client";

import { BadgeCheck, MapPin, Store, TrendingUp } from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";

const STATS = [
  { icon: TrendingUp, label: "Skor peluang", value: "82", tone: "text-success" },
  { icon: Store, label: "Kompetitor 1 km", value: "6", tone: "text-[#ffb4c0]" },
  { icon: MapPin, label: "Balik modal", value: "± 14 bln", tone: "text-[#c9cfff]" },
] as const;

const CUSTOMER = { width: 384, height: 622 };
const CASHIER = { width: 271, height: 264 };

function Sprite({
  name,
  size,
  className,
}: {
  name: string;
  size: typeof CUSTOMER;
  className: string;
}) {
  return (
    <Image
      src={`/images/warung/${name}.webp`}
      alt=""
      width={size.width}
      height={size.height}
      sizes="(min-width: 1024px) 14vw, 33vw"
      className={`warung-sprite ${className}`}
    />
  );
}

function useInView<T extends Element>() {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), {
      rootMargin: "80px",
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return [ref, inView] as const;
}

export function WarungTransactionScene() {
  const [ref, inView] = useInView<HTMLElement>();

  return (
    <figure
      ref={ref}
      data-active={inView || undefined}
      className="warung-scene relative aspect-[4/5] w-full overflow-hidden rounded-3xl border border-line/10 bg-[#2a2140] shadow-[0_30px_80px_-40px_rgba(0,0,0,0.7)]"
    >
      <Image
        src="/images/warung/bg.webp"
        alt="Ilustrasi pembeli membayar dengan QRIS lalu menerima pesanan dari kasir di sebuah warung makan"
        fill
        sizes="(min-width: 1024px) 40vw, 100vw"
        className="object-cover"
      />
      <div aria-hidden="true">
        <span className="warung-glow left-[15.4%] top-[16.4%]" />
        <span className="warung-glow left-[73.7%] top-[10.2%] [animation-delay:-2s]" />

        <div className="warung-cashier">
          <Sprite name="cashier-idle" size={CASHIER} className="warung-cashier-idle" />
          <Sprite name="cashier-hand" size={CASHIER} className="warung-cashier-hand" />
          <Sprite name="cashier-wave" size={CASHIER} className="warung-cashier-wave" />
        </div>

        <Image
          src="/images/warung/counter.webp"
          alt=""
          width={599}
          height={328}
          sizes="(min-width: 1024px) 24vw, 60vw"
          className="absolute left-[41.5%] top-[48.98%] w-[58.5%]"
        />

        <div className="warung-walk warung-enter">
          <Sprite name="cust-walk-1" size={CUSTOMER} className="warung-step" />
          <Sprite
            name="cust-walk-2"
            size={CUSTOMER}
            className="warung-step [animation-delay:-0.3s]"
          />
        </div>
        <Sprite name="cust-scan" size={CUSTOMER} className="warung-cust-scan" />
        <Sprite name="cust-bag" size={CUSTOMER} className="warung-cust-bag" />
        <div className="warung-walk warung-exit">
          <Sprite name="cust-walk-bag-1" size={CUSTOMER} className="warung-step warung-mirror" />
          <Sprite
            name="cust-walk-bag-2"
            size={CUSTOMER}
            className="warung-step warung-mirror [animation-delay:-0.3s]"
          />
        </div>

        <span className="warung-ping" />
        <span className="warung-ping [animation-delay:0.35s]" />
      </div>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(18,16,34,0.4)_0%,rgba(18,16,34,0)_22%,rgba(18,16,34,0)_70%,rgba(18,16,34,0.85)_100%)]"
      />

      <span className="absolute left-4 top-4 inline-flex items-center gap-2 rounded-full border border-white/20 bg-black/35 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-md">
        <span className="h-2 w-2 rounded-full bg-success" />
        Warung Makan · Bogor Tengah
      </span>

      <p className="warung-toast absolute right-4 top-14 inline-flex items-center gap-2 rounded-2xl border border-white/20 bg-[#16132a]/80 px-3 py-2 text-xs text-white shadow-[0_12px_30px_-12px_rgba(0,0,0,0.6)] backdrop-blur-md">
        <BadgeCheck className="h-4 w-4 text-success" aria-hidden="true" />
        <span>
          <span className="block font-medium">Pembayaran QRIS diterima</span>
          <span className="block text-white/70">Rp 32.000 · Nasi rendang</span>
        </span>
      </p>

      <figcaption className="absolute inset-x-4 bottom-4 grid grid-cols-3 gap-2 rounded-2xl border border-white/15 bg-black/40 p-3 text-white backdrop-blur-md">
        {STATS.map(({ icon: Icon, label, value, tone }) => (
          <div key={label} className="min-w-0">
            <p className="flex items-center gap-1 truncate text-[11px] text-white/70">
              <Icon className={`h-3.5 w-3.5 shrink-0 ${tone}`} aria-hidden="true" />
              {label}
            </p>
            <p className="mt-0.5 text-lg font-medium leading-tight">{value}</p>
          </div>
        ))}
      </figcaption>
    </figure>
  );
}
