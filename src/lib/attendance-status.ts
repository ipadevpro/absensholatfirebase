import { AttendanceStatus, Gender } from "@/types";

export interface StatusOption {
  value: AttendanceStatus;
  label: string;
  /** Kelas saat dipilih. Hadir dibuat tenang, pengecualian dibuat menonjol. */
  selected: string;
  /** Kelas teks untuk ringkasan. */
  text: string;
}

const STATUS_OPTIONS: StatusOption[] = [
  {
    value: "hadir",
    label: "Hadir",
    selected: "peer-checked:border-emerald-700 peer-checked:bg-emerald-100 peer-checked:text-emerald-900",
    text: "text-emerald-800",
  },
  {
    value: "sakit",
    label: "Sakit",
    selected: "peer-checked:border-amber-700 peer-checked:bg-amber-700 peer-checked:text-white",
    text: "text-amber-800",
  },
  {
    value: "izin",
    label: "Izin",
    selected: "peer-checked:border-blue-700 peer-checked:bg-blue-700 peer-checked:text-white",
    text: "text-blue-700",
  },
  {
    value: "alpa",
    label: "Alpa",
    selected: "peer-checked:border-red-700 peer-checked:bg-red-700 peer-checked:text-white",
    text: "text-red-700",
  },
  {
    value: "haid",
    label: "Haid",
    selected: "peer-checked:border-purple-700 peer-checked:bg-purple-700 peer-checked:text-white",
    text: "text-purple-700",
  },
];

export function statusOptionsFor(gender: Gender): StatusOption[] {
  return gender === "akhwat" ? STATUS_OPTIONS : STATUS_OPTIONS.filter((o) => o.value !== "haid");
}
