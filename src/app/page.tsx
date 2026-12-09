import { LandingClient } from "@/components/landing/LandingClient";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col bg-canvas text-body">
      <Navbar variant="landing" />
      <div className="flex-1">
        <LandingClient />
      </div>
      <Footer />
    </div>
  );
}
