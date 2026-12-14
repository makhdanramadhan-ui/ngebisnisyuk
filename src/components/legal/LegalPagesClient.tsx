"use client";

import Link from "next/link";
import { tx, useLocale } from "@/lib/client/locale";

export function PrivacyContent() {
  const { locale } = useLocale();
  const isEn = locale === "en";

  return (
    <main className="mx-auto w-full max-w-[920px] flex-1 px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-8">
        <span className="inline-block rounded-full bg-accent/20 px-3 py-1 text-xs font-medium text-accent-soft">
          {tx(locale, "Legal & Privasi", "Legal & Privacy")}
        </span>
        <h1 className="mt-3 text-3xl font-medium tracking-tight text-strong sm:text-4xl">
          {tx(locale, "Kebijakan Privasi", "Privacy Policy")}
        </h1>
        <p className="mt-2 text-xs text-muted">
          {tx(
            locale,
            "Berlaku efektif sejak 8 Desember 2026 · Terakhir diperbarui: 14 Desember 2026",
            "Effective December 8, 2026 · Last updated: December 14, 2026",
          )}
        </p>
      </div>

      <article className="mercury-card space-y-6 rounded-3xl p-6 text-sm leading-relaxed text-muted sm:p-10">
        <section className="space-y-2">
          <h2 className="text-lg font-medium text-strong">
            {isEn ? "1. Service Overview" : "1. Ringkasan Layanan"}
          </h2>
          <p>
            {isEn
              ? "Ngebisnisyuk! is an MSME business planning platform for location mapping, deterministic opportunity scoring, break-even (BEP) simulation, AI strategy, and permit checklists. This Privacy Policy explains what data we collect, process, and store."
              : "Ngebisnisyuk! adalah aplikasi perencanaan bisnis UMKM untuk pemetaan potensi lokasi, perhitungan skor peluang usaha, simulasi balik modal (BEP), saran strategi berbasis AI, dan daftar panduan izin usaha."}
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-medium text-strong">
            {isEn ? "2. Account & Authentication Data" : "2. Data Akun & Autentikasi"}
          </h2>
          <p>
            {isEn
              ? "When you sign in via Google or email/password through Supabase Auth, we store your name, email, and optional profile avatar URL. Session cookies are used solely for authentication; we do not use third-party advertising cookies."
              : "Saat Anda masuk menggunakan Google atau email/kata sandi melalui Supabase Auth, kami menyimpan nama, email, dan URL avatar profil Anda. Cookie sesi hanya digunakan untuk autentikasi; kami tidak menggunakan cookie iklan pihak ketiga."}
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-medium text-strong">
            {isEn ? "3. Private Plans & Revocable Share Links" : "3. Rencana Privat & Tautan Berbagi"}
          </h2>
          <p>
            {isEn
              ? "All saved offline and online plans are private to your account by default. Public read-only snapshots are created only when you explicitly generate a share link and can be revoked at any time."
              : "Semua rencana offline maupun online bersifat privat per akun secara default. Snapshot publik baca-saja hanya dibuat saat Anda menekan Bagikan Link dan dapat dicabut kapan saja."}
          </p>
        </section>

        <p className="pt-2 text-xs">
          <Link href="/ketentuan" className="text-accent-soft hover:underline">
            {tx(locale, "Lihat Syarat & Ketentuan →", "View Terms & Conditions →")}
          </Link>
        </p>
      </article>
    </main>
  );
}

export function TermsContent() {
  const { locale } = useLocale();
  const isEn = locale === "en";

  return (
    <main className="mx-auto w-full max-w-[920px] flex-1 px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-8">
        <span className="inline-block rounded-full bg-accent/20 px-3 py-1 text-xs font-medium text-accent-soft">
          {tx(locale, "Legal & Ketentuan", "Legal & Terms")}
        </span>
        <h1 className="mt-3 text-3xl font-medium tracking-tight text-strong sm:text-4xl">
          {tx(locale, "Syarat & Ketentuan", "Terms & Conditions")}
        </h1>
        <p className="mt-2 text-xs text-muted">
          {tx(
            locale,
            "Berlaku efektif sejak 8 Desember 2026 · Terakhir diperbarui: 14 Desember 2026",
            "Effective December 8, 2026 · Last updated: December 14, 2026",
          )}
        </p>
      </div>

      <article className="mercury-card space-y-6 rounded-3xl p-6 text-sm leading-relaxed text-muted sm:p-10">
        <section className="space-y-2">
          <h2 className="text-lg font-medium text-strong">
            {isEn ? "1. Acceptance of Terms" : "1. Penerimaan Ketentuan"}
          </h2>
          <p>
            {isEn
              ? "By accessing or using Ngebisnisyuk!, you agree to these Terms & Conditions and our Privacy Policy."
              : "Dengan mengakses atau menggunakan Ngebisnisyuk!, Anda menyetujui Syarat & Ketentuan ini serta Kebijakan Privasi kami."}
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-medium text-strong">
            {isEn ? "2. Advisory & Data Disclaimer" : "2. Penafian Data & Rekomendasi"}
          </h2>
          <p>
            {isEn
              ? "Opportunity scores, BEP simulations, AI recommendations, and permit checklists are planning aids based on OpenStreetMap, marketplace benchmarks, and your inputs—not formal financial, tax, or legal advice."
              : "Skor peluang, simulasi BEP, rekomendasi AI, dan checklist perizinan bersifat alat bantu perencanaan berbasis OpenStreetMap, benchmark marketplace, dan input Anda—bukan nasihat keuangan, pajak, atau hukum resmi."}
          </p>
        </section>

        <p className="pt-2 text-xs">
          <Link href="/privasi" className="text-accent-soft hover:underline">
            {tx(locale, "Lihat Kebijakan Privasi →", "View Privacy Policy →")}
          </Link>
        </p>
      </article>
    </main>
  );
}
