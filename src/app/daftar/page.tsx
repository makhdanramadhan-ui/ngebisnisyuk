import { Loader2 } from "lucide-react";
import { Suspense } from "react";
import { AuthFormCard } from "@/components/auth/AuthFormCard";
import { Navbar } from "@/components/layout/Navbar";

export default function RegisterPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar variant="auth" />
      <Suspense
        fallback={
          <main className="flex flex-1 items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-[#5266EB]" aria-hidden="true" />
          </main>
        }
      >
        <AuthFormCard mode="register" />
      </Suspense>
    </div>
  );
}
