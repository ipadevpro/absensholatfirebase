"use client";

import { EmptyState } from "@/components/shared/EmptyState";
import { Skeleton } from "@/components/ui/skeleton";
import { statusOptionsFor } from "@/lib/attendance-status";
import { cn } from "@/lib/utils";
import { AttendanceStatus, Gender, Student } from "@/types";

interface AttendanceListProps {
  students: Student[];
  studentStatuses: Record<string, AttendanceStatus>;
  onStatusChange: (id: string, status: AttendanceStatus) => void;
  gender: Gender;
  loading?: boolean;
  disabled?: boolean;
  /** Tampilkan penanda pada siswa yang belum punya status (setelah mencoba menyimpan). */
  showMissing?: boolean;
}

const rowClass = "px-4 py-3 sm:flex sm:items-center sm:justify-between sm:gap-6 sm:py-2";

export function AttendanceList({
  students,
  studentStatuses,
  onStatusChange,
  gender,
  loading = false,
  disabled = false,
  showMissing = false,
}: AttendanceListProps) {
  const options = statusOptionsFor(gender);
  const optionsClass = cn("grid gap-1.5", options.length === 5 ? "grid-cols-5 sm:w-[25rem]" : "grid-cols-4 sm:w-80");

  if (loading) {
    return (
      <ul aria-label="Memuat daftar siswa" className="divide-y divide-border rounded-xl border border-border bg-card">
        {Array.from({ length: 8 }, (_, i) => (
          <li key={i} className={rowClass}>
            <Skeleton className="mb-2 h-6 w-40 sm:mb-0 sm:h-5" />
            <div className={optionsClass}>
              {options.map((o) => (
                <Skeleton key={o.value} className="h-11 sm:h-10" />
              ))}
            </div>
          </li>
        ))}
      </ul>
    );
  }

  if (students.length === 0) {
    return (
      <div className="rounded-xl border border-border bg-card">
        <EmptyState
          title="Belum ada siswa"
          description="Kelas dan kategori ini belum punya daftar siswa. Admin bisa menambahkannya di halaman Siswa."
        />
      </div>
    );
  }

  return (
    <ul aria-label="Daftar siswa" className="divide-y divide-border rounded-xl border border-border bg-card">
      {students.map((student) => {
        const current = studentStatuses[student.id];
        const isMissing = showMissing && !current;
        return (
          <li key={student.id} id={`siswa-${student.id}`} className={rowClass}>
            <div className="mb-2 flex items-baseline justify-between gap-3 sm:mb-0 sm:min-w-0 sm:flex-1">
              <p className="min-w-0 text-base font-medium leading-6 text-foreground md:text-sm">{student.name}</p>
              {isMissing && <span className="shrink-0 text-sm text-destructive">Belum ditandai</span>}
            </div>
            <div role="radiogroup" aria-label={student.name} className={optionsClass}>
              {options.map((option) => (
                <label key={option.value} className="relative touch-manipulation">
                  <input
                    type="radio"
                    name={`status-${student.id}`}
                    value={option.value}
                    checked={current === option.value}
                    disabled={disabled}
                    onChange={() => onStatusChange(student.id, option.value)}
                    className="peer absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
                  />
                  <span
                    className={cn(
                      "flex h-11 select-none items-center justify-center rounded-lg border border-border text-sm font-medium text-muted-foreground transition-colors duration-100 peer-[:hover:not(:checked)]:bg-accent sm:h-10",
                      "peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 peer-checked:font-semibold",
                      "peer-disabled:opacity-60",
                      isMissing && "border-destructive/60",
                      option.selected
                    )}
                  >
                    {option.label}
                  </span>
                </label>
              ))}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
