"use client";

import { Download, Loader2 } from "lucide-react";
import { useState } from "react";
import { tx, useLocale } from "@/lib/client/locale";
import type { OnlinePdfData } from "./onlinePdfExport";

export type { OnlinePdfData } from "./onlinePdfExport";

export function OnlinePdfDownloadButton({ data }: { data: OnlinePdfData }) {
  const { locale } = useLocale();
  const [generating, setGenerating] = useState(false);

  async function handleDownload() {
    setGenerating(true);
    try {
      const { generateOnlineReportPdf } = await import("./onlinePdfExport");
      const blob = await generateOnlineReportPdf(data, locale);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `ngebisnisyuk-online-${data.analysis.id}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } finally {
      setGenerating(false);
    }
  }

  return (
    <button
      type="button"
      onClick={() => void handleDownload()}
      disabled={generating}
      className="mercury-btn-primary inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium disabled:opacity-60"
    >
      {generating ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
      ) : (
        <Download className="h-3.5 w-3.5" aria-hidden="true" />
      )}
      <span>
        {generating
          ? tx(locale, "Menyiapkan PDF...", "Preparing PDF...")
          : tx(locale, "Unduh PDF", "Download PDF")}
      </span>
    </button>
  );
}
