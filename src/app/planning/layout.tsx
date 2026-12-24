import type { ReactNode } from "react";
import { QueryProvider } from "@/components/providers/QueryProvider";

export default function PlanningLayout({ children }: { children: ReactNode }) {
  return <QueryProvider>{children}</QueryProvider>;
}
