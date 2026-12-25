"use client";

import { Download, Loader2 } from "lucide-react";
import { useState } from "react";
import { tx, useLocale } from "@/lib/client/locale";
import type { ReportPdfData } from "./reportPdfExport";

export type { ReportPdfData } from "./reportPdfExport";

export function ReportPdfDownloadButton({ data }: { data: ReportPdfData }) {
  const { locale } = useLocale();
  const [generating, setGenerating] = useState(false);

  async function handleDownload() {
    setGenerating(true);
    try {
      const { generateReportPdf } = await import("./reportPdfExport");
      const blob = await generateReportPdf(data, locale);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `ngebisnisyuk-laporan-${data.reportId}.pdf`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch {
      // Fallback to clean @media print if client PDF rendering encounters a browser quirk
      window.print();
    } finally {
      setGenerating(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleDownload}
      disabled={generating}
      className="mercury-btn-primary inline-flex h-9 items-center gap-1.5 rounded-4xl px-4 text-xs font-medium disabled:opacity-65"
    >
      {generating ? (
        <>
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          <span>{tx(locale, "Menyiapkan PDF...", "Preparing PDF...")}</span>
        </>
      ) : (
        <>
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{tx(locale, "Unduh PDF", "Download PDF")}</span>
        </>
      )}
    </button>
  );
}
