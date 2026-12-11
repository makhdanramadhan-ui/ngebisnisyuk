import type { Metadata } from "next";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import { PlanningGateway } from "@/components/planning/PlanningGateway";

export const metadata: Metadata = {
  title: "Rencana Bisnis Baru | Ngebisnisyuk!",
  description:
    "Pilih jalur perencanaan bisnis offline (lokasi dan peta) atau online (niche dan marketplace).",
};

export default function PlanningPage() {
  return (
    <div className="flex min-h-screen flex-col bg-canvas text-body">
      <Navbar variant="planning" />
      <div className="flex-1">
        <AuthGuard>
          <PlanningGateway />
        </AuthGuard>
      </div>
      <Footer />
    </div>
  );
}
