import type { ReactNode } from "react";
import { QueryProvider } from "@/components/providers/QueryProvider";

export default function ReportLayout({ children }: { children: ReactNode }) {
  return <QueryProvider>{children}</QueryProvider>;
}
