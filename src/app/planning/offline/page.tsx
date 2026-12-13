import type { Metadata } from "next";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { OfflinePlanner } from "@/components/planning/OfflinePlanner";
import { PlanningHeader, PlanningWorkspace } from "@/components/planning/PlanningWorkspace";

export const metadata: Metadata = {
  title: "Rencana Usaha Offline | Ngebisnisyuk!",
  description: "Analisis lokasi fisik, radius peta, dan persaingan UMKM di Indonesia.",
};

export default function PlanningOfflinePage() {
  return (
    <AuthGuard>
      <PlanningWorkspace mode="offline">
        <PlanningHeader
          mode="offline"
          eyebrow="Rencana lokasi offline"
          title="Rancang usaha offline Anda"
          description="Pilih kategori, tentukan titik usaha, dan baca peluang di sekitar lokasi sebelum memutuskan."
        />
        <OfflinePlanner />
      </PlanningWorkspace>
    </AuthGuard>
  );
}
