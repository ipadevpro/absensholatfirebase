"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { LogOut } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";
import { ADMIN_NAV, MAIN_NAV, NavItem, ROLE_LABELS } from "./navigation";
import { LogoutConfirm } from "./LogoutConfirm";

function NavLinks({ items, pathname }: { items: NavItem[]; pathname: string }) {
  return (
    <ul className="space-y-1">
      {items.map(({ href, label, icon: Icon }) => {
        const isActive = pathname === href;
        return (
          <li key={href}>
            <Link
              href={href}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors duration-150 focus-visible:outline-white",
                isActive ? "bg-white text-primary" : "text-white/80 hover:bg-white/10 hover:text-white"
              )}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden />
              {label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function Sidebar() {
  const pathname = usePathname();
  const { user, profile, role } = useAuth();
  const [confirmLogout, setConfirmLogout] = useState(false);

  return (
    <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col bg-primary text-white md:flex">
      <div className="flex items-center gap-3 px-5 py-5">
        <Image src="/icon-192.png" alt="" width={40} height={40} className="rounded-lg" />
        <div className="min-w-0">
          <p className="text-base font-semibold leading-tight">Absen Sholat</p>
          <p className="text-xs text-white/75">SMP PGII 1 Bandung</p>
        </div>
      </div>

      <nav aria-label="Menu utama" className="flex-1 overflow-y-auto px-3 py-2">
        <NavLinks items={MAIN_NAV} pathname={pathname} />
        {role === "admin" && (
          <>
            <p className="px-3 pb-2 pt-6 text-xs font-medium text-white/70">Kelola data</p>
            <NavLinks items={ADMIN_NAV} pathname={pathname} />
          </>
        )}
      </nav>

      <div className="border-t border-white/15 p-3">
        <div className="px-3 pb-2 pt-1">
          <p className="truncate text-sm font-medium">{profile?.name || user?.email?.split("@")[0] || "Pengguna"}</p>
          <p className="truncate text-xs text-white/75">{role ? ROLE_LABELS[role] : user?.email}</p>
        </div>
        <button
          type="button"
          onClick={() => setConfirmLogout(true)}
          className="flex h-10 w-full items-center gap-3 rounded-lg px-3 text-sm font-medium text-white/80 transition-colors duration-150 hover:bg-white/10 hover:text-white focus-visible:outline-white"
        >
          <LogOut className="h-4 w-4" aria-hidden />
          Keluar
        </button>
      </div>
      <LogoutConfirm open={confirmLogout} onClose={() => setConfirmLogout(false)} />
    </aside>
  );
}
