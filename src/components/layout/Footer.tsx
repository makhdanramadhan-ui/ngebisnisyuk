import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-line/10 bg-canvas py-6">
      <div className="mx-auto flex max-w-[1360px] flex-col items-center justify-between gap-2 px-4 text-xs text-muted sm:flex-row sm:px-6 lg:px-8">
        <p>
          <strong className="font-medium text-strong">Ngebisnisyuk!</strong> — Siap Membantu Bisnis
          Impianmu.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
          <Link href="/privasi" className="text-muted transition-colors hover:text-strong">
            Kebijakan Privasi
          </Link>
          <Link href="/ketentuan" className="text-muted transition-colors hover:text-strong">
            Syarat &amp; Ketentuan
          </Link>
          <span className="hidden text-line/20 sm:inline" aria-hidden="true">
            ·
          </span>
          <p>Data peta &amp; POI: OpenStreetMap · Rumus skor &amp; BEP deterministik</p>
        </div>
      </div>
    </footer>
  );
}
