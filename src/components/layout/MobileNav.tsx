"use client";

import Link from "next/link";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { CircleUserRound, LogOut, Menu } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ADMIN_NAV, MAIN_NAV, ROLE_LABELS } from "./navigation";
import { LogoutConfirm } from "./LogoutConfirm";

const itemClass =
  "flex h-14 flex-1 flex-col items-center justify-center gap-1 rounded-lg text-xs font-medium touch-manipulation";
const rowClass =
  "flex h-12 w-full items-center gap-3 rounded-lg px-3 text-base font-medium hover:bg-accent touch-manipulation";

export function MobileNav() {
  const pathname = usePathname();
  const { user, profile, role } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);

  const isAdmin = role === "admin";
  const menuActive = isAdmin && ADMIN_NAV.some((item) => item.href === pathname);
  const MenuIcon = isAdmin ? Menu : CircleUserRound;

  return (
    <nav
      aria-label="Menu utama"
      className="fixed inset-x-0 bottom-0 z-40 flex h-[calc(4rem+env(safe-area-inset-bottom,0px))] items-start gap-1 border-t border-border bg-card px-2 pt-1 md:hidden"
    >
      {MAIN_NAV.map(({ href, label, icon: Icon }) => {
        const isActive = pathname === href;
        return (
          <Link
            key={href}
            href={href}
            aria-current={isActive ? "page" : undefined}
            className={cn(itemClass, isActive ? "bg-secondary text-primary" : "text-muted-foreground")}
          >
            <Icon className="h-5 w-5" aria-hidden />
            {label}
          </Link>
        );
      })}
      <button
        type="button"
        onClick={() => setMenuOpen(true)}
        aria-haspopup="dialog"
        className={cn(itemClass, menuActive ? "bg-secondary text-primary" : "text-muted-foreground")}
      >
        <MenuIcon className="h-5 w-5" aria-hidden />
        {isAdmin ? "Lainnya" : "Akun"}
      </button>

      <Dialog open={menuOpen} onOpenChange={setMenuOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{profile?.name || user?.email?.split("@")[0] || "Akun"}</DialogTitle>
            <DialogDescription>
              {role ? ROLE_LABELS[role] : "Peran belum terdaftar"}
              {user?.email ? ` · ${user.email}` : ""}
            </DialogDescription>
          </DialogHeader>
          <ul className="-mx-2 space-y-1">
            {isAdmin &&
              ADMIN_NAV.map(({ href, label, icon: Icon }) => (
                <li key={href}>
                  <Link
                    href={href}
                    onClick={() => setMenuOpen(false)}
                    aria-current={pathname === href ? "page" : undefined}
                    className={cn(rowClass, pathname === href && "bg-secondary text-primary")}
                  >
                    <Icon className="h-5 w-5 text-muted-foreground" aria-hidden />
                    {label}
                  </Link>
                </li>
              ))}
            <li className={cn(isAdmin && "border-t border-border pt-1")}>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setConfirmLogout(true);
                }}
                className={cn(rowClass, "text-destructive")}
              >
                <LogOut className="h-5 w-5" aria-hidden />
                Keluar
              </button>
            </li>
          </ul>
        </DialogContent>
      </Dialog>
      <LogoutConfirm open={confirmLogout} onClose={() => setConfirmLogout(false)} />
    </nav>
  );
}
