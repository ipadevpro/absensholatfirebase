"use client";

import { ReactNode } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Notice } from "@/components/shared/Notice";

export function AdminOnly({ children }: { children: ReactNode }) {
  const { role, loading } = useAuth();
  if (loading && !role) return null;
  if (role !== "admin") {
    return (
      <Notice title="Halaman ini khusus admin">
        Hubungi admin sekolah jika perlu mengubah data di halaman ini.
      </Notice>
    );
  }
  return <>{children}</>;
}
