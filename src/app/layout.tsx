import type { Metadata } from "next";
import { Suspense, ViewTransition } from "react";
import { IBM_Plex_Mono, Newsreader, Plus_Jakarta_Sans } from "next/font/google";
import { AssistantWidget } from "@/components/assistant/AssistantWidget";
import { QueryProvider } from "@/components/providers/QueryProvider";
import { THEME_INIT_SCRIPT } from "@/lib/client/theme";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-sans-mercury",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

const newsreader = Newsreader({
  variable: "--font-serif-mercury",
  subsets: ["latin"],
  weight: ["400", "500"],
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
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "https://ngebisnisyuk.vercel.app"),
  title: {
    default: "Ngebisnisyuk! — Siap Membantu Bisnis Impianmu",
    template: "%s — Ngebisnisyuk!",
  },
  description:
    "Platform perencanaan dan pembangunan bisnis UMKM Indonesia: pemetaan potensi lokasi, skor peluang usaha, simulasi modal & balik modal, strategi AI, dan panduan izin usaha.",
  openGraph: {
    type: "website",
    locale: "id_ID",
    siteName: "Ngebisnisyuk!",
    title: "Ngebisnisyuk! — Siap Membantu Bisnis Impianmu",
    description:
      "Cek persaingan sebelum buka usaha: pemetaan lokasi OpenStreetMap, skor peluang deterministik, simulasi BEP, AI Business Advisor, dan checklist izin usaha.",
    images: [
      { url: "/images/logo-ngebisnisyuk.png", width: 512, height: 512, alt: "Ngebisnisyuk!" },
    ],
  },
  twitter: {
    card: "summary",
    title: "Ngebisnisyuk! — Siap Membantu Bisnis Impianmu",
    description:
      "Platform perencanaan bisnis UMKM Indonesia berbasis data lokasi, simulasi BEP, dan AI Business Advisor.",
    images: ["/images/logo-ngebisnisyuk.png"],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      data-theme="dark"
      suppressHydrationWarning
      className={`${plusJakartaSans.variable} ${newsreader.variable} ${ibmPlexMono.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-full bg-canvas text-body font-sans selection:bg-accent/30 selection:text-strong">
        <QueryProvider>
          <ViewTransition default="none" update="page-swap">
            {children}
          </ViewTransition>
          <Suspense fallback={null}>
            <AssistantWidget />
          </Suspense>
        </QueryProvider>
      </body>
    </html>
  );
}
