import type { Metadata } from "next";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import { PrivacyContent } from "@/components/legal/LegalPagesClient";

export const metadata: Metadata = {
  title: "Kebijakan Privasi — Ngebisnisyuk!",
  description:
    "Penjelasan mengenai data yang dikumpulkan, diproses, dan disimpan oleh Ngebisnisyuk!.",
};

export default function PrivacyPage() {
  return (
    <div className="flex min-h-screen flex-col bg-canvas text-body">
      <Navbar variant="auth" />
      <PrivacyContent />
      <Footer />
    </div>
  );
}
