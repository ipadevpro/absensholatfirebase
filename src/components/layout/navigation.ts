import { BarChart3, ClipboardCheck, GraduationCap, Home, Settings, UserCheck, Users, type LucideIcon } from "lucide-react";
import { UserRole } from "@/contexts/AuthContext";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

export const MAIN_NAV: NavItem[] = [
  { href: "/dashboard", label: "Beranda", icon: Home },
  { href: "/dashboard/attendance", label: "Absensi", icon: ClipboardCheck },
  { href: "/dashboard/reports", label: "Laporan", icon: BarChart3 },
];

export const ADMIN_NAV: NavItem[] = [
  { href: "/dashboard/students", label: "Siswa", icon: GraduationCap },
  { href: "/dashboard/coordinators", label: "Koordinator", icon: UserCheck },
  { href: "/dashboard/supervisors", label: "Pembina", icon: Users },
  { href: "/dashboard/settings", label: "Pengaturan", icon: Settings },
];

export const ROLE_LABELS: Record<Exclude<UserRole, null>, string> = {
  admin: "Admin",
  supervisor: "Pembina",
  coordinator: "Koordinator",
};
