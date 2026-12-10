import { AuthGuard } from "@/components/auth/AuthGuard";
import { HomeClient } from "@/components/home/HomeClient";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";

export default function DashboardPage() {
  return (
    <div className="app-backdrop flex min-h-screen flex-col text-body">
      <Navbar variant="dashboard" />
      <div className="flex-1">
        <AuthGuard>
          <HomeClient />
        </AuthGuard>
      </div>
      <Footer />
    </div>
  );
}
