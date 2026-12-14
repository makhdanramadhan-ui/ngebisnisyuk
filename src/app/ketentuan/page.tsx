import type { Metadata } from "next";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import { TermsContent } from "@/components/legal/LegalPagesClient";

export const metadata: Metadata = {
  title: "Syarat & Ketentuan — Ngebisnisyuk!",
  description: "Syarat dan ketentuan penggunaan layanan Ngebisnisyuk!.",
};

export default function TermsPage() {
  return (
    <div className="flex min-h-screen flex-col bg-canvas text-body">
      <Navbar variant="auth" />
      <TermsContent />
      <Footer />
    </div>
  );
}
