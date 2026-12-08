import { LandingClient } from "@/components/landing/LandingClient";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#171721] text-[#EDEDF3]">
      <Navbar variant="landing" />
      <div className="flex-1">
        <LandingClient />
      </div>
      <Footer />
    </div>
  );
}
