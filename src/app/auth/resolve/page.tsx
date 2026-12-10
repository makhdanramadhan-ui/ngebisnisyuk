"use client";

import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { resolvePostLoginPath } from "@/lib/auth/client";

export default function AuthResolvePage() {
  const router = useRouter();

  useEffect(() => {
    let cancelled = false;

    resolvePostLoginPath(null)
      .then((target) => {
        if (!cancelled) router.replace(target);
      })
      .catch(() => {
        if (!cancelled) router.replace("/planning");
      });

    return () => {
      cancelled = true;
    };
  }, [router]);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-3 bg-canvas px-4 text-sm text-muted">
      <Loader2 className="h-6 w-6 animate-spin text-accent-soft" aria-hidden="true" />
      <span>Menyiapkan workspace Anda...</span>
    </main>
  );
}
