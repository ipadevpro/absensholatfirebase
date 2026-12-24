import { useRef } from "react";

/**
 * Radix hanya mengembalikan fokus bila dialog dibuka lewat <Trigger>. Dialog di aplikasi ini dibuka lewat state,
 * jadi elemen asal dicatat saat dibuka dan difokuskan lagi saat ditutup.
 */
export function useRestoreFocus() {
  const origin = useRef<HTMLElement | null>(null);
  return {
    onOpenAutoFocus: () => {
      origin.current = document.activeElement as HTMLElement | null;
    },
    onCloseAutoFocus: (event: Event) => {
      event.preventDefault();
      origin.current?.focus();
    },
  };
}

/** Mempertahankan isi terakhir selama animasi menutup, agar judul tidak berubah sekejap. */
export function useLastOpen<T>(open: boolean, content: T): T {
  const last = useRef(content);
  if (open) last.current = content;
  return last.current;
}
