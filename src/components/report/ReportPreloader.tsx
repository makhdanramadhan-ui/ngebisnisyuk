"use client";

import { useEffect } from "react";
import { preloadReport } from "@/lib/client/reportPreload";

export function ReportPreloader({ reportId }: { reportId: string }) {
  useEffect(() => preloadReport(reportId), [reportId]);
  return null;
}
