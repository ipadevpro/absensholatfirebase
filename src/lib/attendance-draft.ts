import { AttendanceStatus } from "@/types";

export type StatusMap = Record<string, AttendanceStatus>;

const PREFIX = "absen-draf:";

/** Isian yang belum disimpan bertahan saat pindah jadwal, pindah halaman, atau memuat ulang tab. */
export function readDraft(scheduleKey: string): StatusMap {
  try {
    const raw = window.sessionStorage.getItem(PREFIX + scheduleKey);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function writeDraft(scheduleKey: string, edits: StatusMap): void {
  try {
    if (Object.keys(edits).length === 0) window.sessionStorage.removeItem(PREFIX + scheduleKey);
    else window.sessionStorage.setItem(PREFIX + scheduleKey, JSON.stringify(edits));
  } catch {
    // Penyimpanan penuh atau diblokir: isian tetap ada di layar, hanya tidak bertahan saat pindah
  }
}

export function clearDrafts(): void {
  try {
    Object.keys(window.sessionStorage)
      .filter((key) => key.startsWith(PREFIX))
      .forEach((key) => window.sessionStorage.removeItem(key));
  } catch {
    // Tidak ada yang perlu dibersihkan
  }
}

/** Isian yang benar-benar berbeda dari data tersimpan. */
export function pendingEdits(saved: StatusMap, edits: StatusMap): StatusMap {
  return Object.fromEntries(Object.entries(edits).filter(([id, status]) => saved[id] !== status));
}

/** Menandai hadir hanya untuk siswa yang belum punya status, tanpa menimpa sakit/izin/alpa/haid. */
export function markRemainingPresent(studentIds: string[], statuses: StatusMap): StatusMap {
  return Object.fromEntries(studentIds.filter((id) => !statuses[id]).map((id) => [id, "hadir" as const]));
}
