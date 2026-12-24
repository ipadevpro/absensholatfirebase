"use client";

import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { clearDrafts } from "@/lib/attendance-draft";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";

export function LogoutConfirm({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { logout } = useAuth();
  const router = useRouter();

  return (
    <ConfirmDialog
      open={open}
      title="Keluar dari Absen Sholat?"
      description="Email dan password diperlukan untuk masuk lagi. Absensi yang belum disimpan akan hilang."
      confirmLabel="Keluar"
      onCancel={onClose}
      onConfirm={async () => {
        clearDrafts();
        await logout();
        router.push("/login");
      }}
    />
  );
}
