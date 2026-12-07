import type { Metadata } from "next";
import { IBM_Plex_Mono, Instrument_Serif, Inter } from "next/font/google";
import { QueryProvider } from "@/components/providers/QueryProvider";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const instrumentSerif = Instrument_Serif({
  variable: "--font-instrument-serif",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  variable: "--font-ibm-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Ngebisnisyuk! — Bangun bisnis berbasis data",
  description:
    "Platform perencanaan dan pembangunan bisnis UMKM Indonesia: pemetaan potensi lokasi, skor peluang usaha, simulasi modal & balik modal, strategi AI, dan panduan izin usaha.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`${inter.variable} ${instrumentSerif.variable} ${ibmPlexMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#FBFCFD] text-[#272735] font-sans selection:bg-[#5266EB]/15 selection:text-[#1E1E2A]">
        <QueryProvider>{children}</QueryProvider>
      </body>
    </html>
  );
}
