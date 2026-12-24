import type { ReactNode } from "react";
import { cn } from "@/lib/client/format";

type OfflineChartGridProps = {
  score: ReactNode;
  ranking: ReactNode;
  cashflow: ReactNode;
  map: ReactNode;
  composition: ReactNode;
  comparison: ReactNode;
  widePreview?: boolean;
};

export function OfflineChartGrid({
  score,
  ranking,
  cashflow,
  map,
  composition,
  comparison,
  widePreview = false,
}: OfflineChartGridProps) {
  const rows = cn("grid gap-4", widePreview ? "grid-cols-12" : "grid-cols-1 md:grid-cols-12");
  const short = cn("min-w-0", widePreview ? "col-span-5" : "md:col-span-5");
  const long = cn("min-w-0", widePreview ? "col-span-7" : "md:col-span-7");

  return (
    <div className={cn("grid gap-4", widePreview ? "grid-cols-12" : "grid-cols-1 xl:grid-cols-12")}>
      <div
        className={cn("flex min-w-0 flex-col gap-4", widePreview ? "col-span-7" : "xl:col-span-7")}
      >
        <div className={rows}>
          <div className={short}>{score}</div>
          <div className={long}>{ranking}</div>
        </div>
        <div className={rows}>
          <div className={long}>{cashflow}</div>
          <div className={short}>{map}</div>
        </div>
      </div>
      <div
        className={cn(
          "grid min-w-0 gap-4",
          widePreview
            ? "col-span-5 grid-cols-1"
            : "grid-cols-1 md:grid-cols-2 xl:col-span-5 xl:grid-cols-1",
        )}
      >
        <div className="min-w-0">{composition}</div>
        <div className="min-w-0">{comparison}</div>
      </div>
    </div>
  );
}
