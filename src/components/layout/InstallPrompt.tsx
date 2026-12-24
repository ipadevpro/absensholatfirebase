"use client";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";
import { usePathname } from "next/navigation";

export function InstallPrompt() {
  const pathname = usePathname();
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [show, setShow] = useState(false);

  useEffect(() => {
    // Check if app is already installed
    if (window.matchMedia('(display-mode: standalone)').matches) {
      return;
    }

    const handler = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
      // Only show if not dismissed before in this session
      if (!sessionStorage.getItem('pwa-prompt-dismissed')) {
        setShow(true);
      }
    };

    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") {
      setShow(false);
      setDeferredPrompt(null);
    }
  };

  const handleDismiss = () => {
    setShow(false);
    sessionStorage.setItem('pwa-prompt-dismissed', 'true');
  };

  // Hanya di Beranda, supaya tidak menutupi tombol simpan di halaman absensi
  if (!show || pathname !== "/dashboard") return null;

  return (
    <div className="bottom-nav fixed inset-x-3 z-30 mb-3 flex items-center justify-between gap-3 rounded-xl border border-border bg-card p-3 pl-4 shadow-[0_8px_24px_rgba(16,36,28,0.07)] md:bottom-4 md:left-auto md:right-4 md:mb-0 md:max-w-sm">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-foreground">Pasang di layar utama</p>
        <p className="text-sm text-muted-foreground">Buka absensi tanpa lewat browser.</p>
      </div>
      <div className="flex shrink-0 items-center">
        <Button size="sm" onClick={handleInstall}>Pasang</Button>
        <Button size="icon" variant="ghost" onClick={handleDismiss} aria-label="Tutup ajakan pasang">
          <X />
        </Button>
      </div>
    </div>
  );
}
