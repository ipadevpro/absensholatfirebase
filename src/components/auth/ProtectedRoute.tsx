"use client";

import { useAuth } from "@/contexts/AuthContext";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.push("/login");
    }
  }, [user, loading, router]);

  // If user is present (e.g. hydrated/cached), render layout shell smoothly
  if (user) {
    return <>{children}</>;
  }

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center" role="status">
        <span className="sr-only">Memuat aplikasi</span>
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-border border-b-primary" aria-hidden />
      </div>
    );
  }

  return null;
}
