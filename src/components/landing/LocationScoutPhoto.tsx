import { MapPin, Store, TrendingUp } from "lucide-react";
import Image from "next/image";

const STATS = [
  { icon: TrendingUp, label: "Skor peluang", value: "82", tone: "text-success" },
  { icon: Store, label: "Kompetitor 1 km", value: "6", tone: "text-[#ffb4c0]" },
  { icon: MapPin, label: "Balik modal", value: "± 14 bln", tone: "text-[#c9cfff]" },
] as const;

export function LocationScoutPhoto() {
  return (
    <figure className="relative aspect-[4/5] w-full overflow-hidden rounded-3xl border border-line/10 bg-[#1b1830] shadow-[0_30px_80px_-40px_rgba(0,0,0,0.7)]">
      <Image
        src="/images/scout-street-dusk.webp"
        alt="Deretan ruko dengan kedai kopi yang menyala di jalan basah saat senja"
        fill
        sizes="(min-width: 1024px) 40vw, 100vw"
        className="animate-scout-drift object-cover"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[linear-gradient(180deg,rgba(18,16,34,0.45)_0%,rgba(18,16,34,0)_28%,rgba(18,16,34,0)_55%,rgba(18,16,34,0.88)_100%)]"
      />

      <div
        aria-hidden="true"
        className="absolute left-[51%] top-[66%] -translate-x-1/2 -translate-y-1/2"
      >
        <span className="block h-24 w-56 rounded-[50%] border border-accent-soft/70 bg-accent/15" />
        <span className="animate-scout-ring absolute inset-0 rounded-[50%] border-2 border-accent-soft/80" />
      </div>
      <div
        aria-hidden="true"
        className="animate-scout-float absolute left-[51%] top-[50%] -translate-x-1/2 -translate-y-full"
      >
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-accent text-white shadow-[0_10px_30px_rgba(82,102,235,0.6)] ring-4 ring-white/20">
          <MapPin className="h-5 w-5" />
        </span>
      </div>

      <span className="absolute left-4 top-4 inline-flex items-center gap-2 rounded-full border border-white/20 bg-black/35 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-md">
        <span className="h-2 w-2 rounded-full bg-success" />
        Kedai Kopi · Bogor Tengah
      </span>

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
