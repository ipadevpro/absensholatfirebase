"use client";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/shared/EmptyState";
import { genderLabel } from "@/lib/labels";
import { Student } from "@/types";

interface StudentListProps {
  students: Student[];
  loading?: boolean;
  selectedIds: string[];
  onSelectionChange: (ids: string[]) => void;
  onEdit: (student: Student) => void;
  onDelegate: (student: Student) => void;
  onDelete: (students: Student[]) => void;
  onClearFilters: () => void;
}

export function StudentList({
  students,
  loading = false,
  selectedIds,
  onSelectionChange,
  onEdit,
  onDelegate,
  onDelete,
  onClearFilters,
}: StudentListProps) {
  if (loading) {
    return (
      <ul aria-label="Memuat daftar siswa" className="divide-y divide-border rounded-xl border border-border bg-card">
        {Array.from({ length: 8 }, (_, i) => (
          <li key={i} className="flex h-16 items-center gap-4 px-4 md:h-14">
            <Skeleton className="h-5 w-5" />
            <Skeleton className="h-5 w-44" />
          </li>
        ))}
      </ul>
    );
  }

  if (students.length === 0) {
    return (
      <div className="rounded-xl border border-border bg-card">
        <EmptyState
          title="Tidak ada siswa yang cocok"
          description="Ubah kata pencarian atau kategori untuk melihat siswa lain."
          action={<Button variant="outline" onClick={onClearFilters}>Hapus filter</Button>}
        />
      </div>
    );
  }

  const allSelected = selectedIds.length === students.length;

  return (
    <div className="rounded-xl border border-border bg-card">
      <div className="flex min-h-[3.25rem] flex-wrap items-center justify-between gap-x-4 border-b border-border px-4">
        <label className="flex min-h-[2.75rem] cursor-pointer items-center gap-4 text-sm font-medium">
          <Checkbox
            checked={allSelected ? true : selectedIds.length > 0 ? "indeterminate" : false}
            onCheckedChange={() => onSelectionChange(allSelected ? [] : students.map((s) => s.id))}
          />
          {selectedIds.length > 0 ? `${selectedIds.length} dipilih` : `Pilih semua (${students.length})`}
        </label>
        {selectedIds.length > 0 && (
          <Button
            variant="ghost"
            size="sm"
            className="-mr-2 text-destructive hover:bg-destructive/10 hover:text-destructive"
            onClick={() => onDelete(students.filter((s) => selectedIds.includes(s.id)))}
          >
            Hapus {selectedIds.length} siswa
          </Button>
        )}
      </div>
      <ul aria-label="Daftar siswa" className="divide-y divide-border">
        {students.map((student) => (
          <li key={student.id} className="flex items-center gap-4 py-2 pl-4 pr-2">
            <Checkbox
              checked={selectedIds.includes(student.id)}
              onCheckedChange={() =>
                onSelectionChange(
                  selectedIds.includes(student.id)
                    ? selectedIds.filter((id) => id !== student.id)
                    : [...selectedIds, student.id]
                )
              }
              aria-label={`Pilih ${student.name}`}
            />
            <div className="min-w-0 flex-1 md:grid md:grid-cols-[minmax(0,1fr)_7rem_5rem] md:items-center md:gap-4">
              <p className="text-base font-medium leading-6 md:text-sm">{student.name}</p>
              <p className="text-sm tabular-nums text-muted-foreground md:hidden">
                {student.nis ? `NIS ${student.nis} · ` : ""}{genderLabel(student.gender)}
              </p>
              <p className="hidden text-sm tabular-nums text-muted-foreground md:block">
                <span className="sr-only">NIS </span>{student.nis || "Belum ada NIS"}
              </p>
              <p className="hidden text-sm text-muted-foreground md:block">{genderLabel(student.gender)}</p>
            </div>
            <div className="flex shrink-0">
              <Button
                variant="ghost"
                size="sm"
                className="hidden lg:inline-flex"
                onClick={() => onDelegate(student)}
                aria-label={`Jadikan ${student.name} koordinator`}
              >
                Jadikan koordinator
              </Button>
              <Button variant="ghost" size="sm" onClick={() => onEdit(student)} aria-label={`Ubah ${student.name}`}>
                Ubah
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="hidden text-destructive hover:bg-destructive/10 hover:text-destructive lg:inline-flex"
                onClick={() => onDelete([student])}
                aria-label={`Hapus ${student.name}`}
              >
                Hapus
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
