import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-white/10 bg-[#171721] py-6">
      <div className="mx-auto flex max-w-[1360px] flex-col items-center justify-between gap-2 px-4 text-xs text-[#C3C3CC] sm:flex-row sm:px-6 lg:px-8">
        <p>
          <strong className="font-medium text-[#F4F5F9]">Ngebisnisyuk!</strong> — Siap Membantu
          Bisnis Impianmu.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
          <Link href="/privasi" className="text-[#C3C3CC] transition-colors hover:text-[#F4F5F9]">
            Kebijakan Privasi
          </Link>
          <Link href="/ketentuan" className="text-[#C3C3CC] transition-colors hover:text-[#F4F5F9]">
            Syarat &amp; Ketentuan
          </Link>
          <span className="hidden text-white/20 sm:inline" aria-hidden="true">
            ·
          </span>
          <p>Data peta &amp; POI: OpenStreetMap · Rumus skor &amp; BEP deterministik</p>
        </div>
      </div>
    </footer>
  );
}
