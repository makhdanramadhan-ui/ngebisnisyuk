import type { Metadata } from "next";
import { Suspense } from "react";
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
  title: "Ngebisnisyuk! — Siap Membantu Bisnis Impianmu",
  description:
    "Platform perencanaan dan pembangunan bisnis UMKM Indonesia: pemetaan potensi lokasi, skor peluang usaha, simulasi modal & balik modal, strategi AI, dan panduan izin usaha.",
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
          {children}
          <Suspense fallback={null}>
            <AssistantWidget />
          </Suspense>
        </QueryProvider>
      </body>
    </html>
  );
}
