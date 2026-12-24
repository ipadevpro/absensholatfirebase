import { AVAILABLE_CLASSES } from "@/lib/constants";
import { Gender, PrayerType } from "@/types";

const PRAYER_LABELS: Record<PrayerType, string> = {
  zuhur: "Zuhur",
  ashar: "Ashar",
  jumat: "Jum'at",
};

export const MONTH_NAMES = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];

export function prayerLabel(prayer: string): string {
  return PRAYER_LABELS[prayer as PrayerType] ?? prayer;
}

export function genderLabel(gender?: Gender | string): string {
  if (gender === "ikhwan") return "Ikhwan";
  if (gender === "akhwat") return "Akhwat";
  return "-";
}

export function classLabel(classId?: string | null): string {
  if (!classId) return "-";
  return AVAILABLE_CLASSES.find((c) => c.id === classId)?.name || classId.toUpperCase();
}

export function attendanceHref(params: {
  date: string;
  prayer: string;
  classId?: string;
  gender?: string;
}): string {
  const search = new URLSearchParams({ date: params.date, prayer: params.prayer });
  if (params.classId) search.set("kelas", params.classId);
  if (params.gender) search.set("kategori", params.gender);
  return `/dashboard/attendance?${search.toString()}`;
}
