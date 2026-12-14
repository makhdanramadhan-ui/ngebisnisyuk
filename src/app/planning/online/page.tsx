import type { Metadata } from "next";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { OnlinePlanner } from "@/components/planning/OnlinePlanner";
import { PlanningHeader, PlanningWorkspace } from "@/components/planning/PlanningWorkspace";

export const metadata: Metadata = {
  title: "Rencana Usaha Online | Ngebisnisyuk!",
  description:
    "Analisis niche marketplace, harga pasar, margin, dan simulasi balik modal usaha online.",
};

export default function PlanningOnlinePage() {
  return (
    <AuthGuard>
      <PlanningWorkspace mode="online">
        <PlanningHeader title="Rencana usaha online" titleEn="Online business plan" />
        <OnlinePlanner />
      </PlanningWorkspace>
    </AuthGuard>
  );
}
