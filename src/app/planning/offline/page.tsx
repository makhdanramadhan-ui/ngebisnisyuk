import type { Metadata } from "next";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { OfflinePlanner } from "@/components/planning/OfflinePlanner";
import { PlanningHeader, PlanningWorkspace } from "@/components/planning/PlanningWorkspace";

export const metadata: Metadata = {
  title: "Rencana Lokasi Offline | Ngebisnisyuk!",
  description: "Analisis lokasi fisik, radius peta, dan persaingan UMKM di Indonesia.",
};

export default function PlanningOfflinePage() {
  return (
    <AuthGuard>
      <PlanningWorkspace mode="offline">
        <PlanningHeader title="Rencana lokasi offline" titleEn="Offline location plan" />
        <OfflinePlanner />
      </PlanningWorkspace>
    </AuthGuard>
  );
}
