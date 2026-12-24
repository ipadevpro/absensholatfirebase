"use client";

import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { Sidebar } from "@/components/layout/Sidebar";
import { MobileNav } from "@/components/layout/MobileNav";
import { InstallPrompt } from "@/components/layout/InstallPrompt";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ProtectedRoute>
      <div className="flex h-dvh overflow-hidden bg-background">
        <a
          href="#konten"
          className="sr-only z-50 rounded-lg bg-card px-4 py-3 text-sm font-semibold text-primary focus:not-sr-only focus:absolute focus:left-3 focus:top-3"
        >
          Lewati ke konten
        </a>
        <Sidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <main id="konten" tabIndex={-1} className="flex-1 overflow-y-auto pt-[env(safe-area-inset-top,0px)] outline-none">
            {/* Ruang untuk navigasi bawah ada di sini, bukan di <main>, agar bilah sticky menempel tepat di atasnya. */}
            <div className="pb-nav md:pb-0">
              <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-6 md:px-8 md:py-8">{children}</div>
            </div>
          </main>
          <MobileNav />
          <InstallPrompt />
        </div>
      </div>
    </ProtectedRoute>
  );
}
