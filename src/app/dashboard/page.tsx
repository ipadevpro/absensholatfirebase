"use client";

import { useAuth } from "@/contexts/AuthContext";
import { Notice } from "@/components/shared/Notice";
import { AdminOverview } from "./components/AdminOverview";
import { SupervisorOverview } from "./components/SupervisorOverview";
import { CoordinatorOverview } from "./components/CoordinatorOverview";

export default function DashboardPage() {
  const { role, profile, loading } = useAuth();

  if (role === "admin") return <AdminOverview />;
  if (role === "supervisor" && profile) return <SupervisorOverview profile={profile} />;
  if (role === "coordinator" && profile) return <CoordinatorOverview profile={profile} />;
  if (loading) return null;

  return (
    <Notice title="Akun ini belum punya peran">
      Minta admin sekolah mendaftarkan akun sebagai koordinator atau pembina, lalu masuk lagi.
    </Notice>
  );
}
