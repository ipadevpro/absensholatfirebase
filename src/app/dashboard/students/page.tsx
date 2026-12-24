"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AdminOnly } from "@/components/shared/AdminOnly";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { EmptyState } from "@/components/shared/EmptyState";
import { Field } from "@/components/shared/Field";
import { LoadError } from "@/components/shared/LoadError";
import { PageHeader } from "@/components/shared/PageHeader";
import { useAuth } from "@/contexts/AuthContext";
import { AVAILABLE_CLASSES } from "@/lib/constants";
import { addStudent, deleteStudents, getStudentsByClass, updateStudent } from "@/lib/db/students";
import { Student } from "@/types";
import { BulkNISDialog } from "./components/BulkNISDialog";
import { BulkStudentDialog } from "./components/BulkStudentDialog";
import { DelegationDialog } from "./components/DelegationDialog";
import { StudentForm } from "./components/StudentForm";
import { StudentList } from "./components/StudentList";

type Panel =
  | { kind: "add" | "bulk" | "nis" }
  | { kind: "edit" | "delegate"; student: Student }
  | null;

function ClassPicker() {
  const grades = Array.from(new Set(AVAILABLE_CLASSES.map((c) => c.id.charAt(0))));
  return (
    <>
      <PageHeader title="Siswa" description="Pilih kelas untuk melihat dan mengubah daftar siswanya." />
      {grades.map((grade) => (
        <section key={grade} aria-labelledby={`kelas-${grade}`} className="space-y-3">
          <h2 id={`kelas-${grade}`} className="text-lg font-semibold">Kelas {grade}</h2>
          <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-9">
            {AVAILABLE_CLASSES.filter((c) => c.id.startsWith(grade)).map((c) => (
              <li key={c.id}>
                <Link
                  href={`/dashboard/students?kelas=${c.id}`}
                  className="flex h-14 items-center justify-center rounded-lg border border-border bg-card text-base font-semibold tabular-nums transition-colors duration-150 hover:border-primary hover:bg-secondary hover:text-primary"
                >
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}

function ClassStudents({ classId, className }: { classId: string; className: string }) {
  const [students, setStudents] = useState<Student[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [search, setSearch] = useState("");
  const [gender, setGender] = useState("all");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [panel, setPanel] = useState<Panel>(null);
  const [toDelete, setToDelete] = useState<Student[]>([]);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      setStudents(await getStudentsByClass(classId));
    } catch (e) {
      console.error("Error loading students:", e);
      setFailed(true);
    }
  }, [classId]);

  useEffect(() => {
    load();
  }, [load]);

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    return (students ?? []).filter(
      (s) =>
        (gender === "all" || s.gender === gender) &&
        (!term || s.name.toLowerCase().includes(term) || (s.nis ?? "").toLowerCase().includes(term))
    );
  }, [students, search, gender]);

  // Pilihan hanya berlaku untuk siswa yang sedang terlihat, supaya tidak ada yang terhapus di balik filter
  const selected = visible.filter((s) => selectedIds.includes(s.id));

  const closePanel = () => setPanel(null);

  const saveStudent = async (data: Omit<Student, "id" | "createdAt">): Promise<boolean> => {
    try {
      if (panel?.kind === "edit") await updateStudent(panel.student.id, data);
      else await addStudent(data);
      toast.success(panel?.kind === "edit" ? `Data ${data.name} disimpan` : `${data.name} ditambahkan`);
      closePanel();
      load();
      return true;
    } catch (e) {
      console.error("Error saving student:", e);
      return false;
    }
  };

  const confirmDelete = async () => {
    const targets = toDelete;
    setToDelete([]);
    try {
      await deleteStudents(targets.map((s) => s.id));
      setSelectedIds([]);
      load();
      toast.success(targets.length === 1 ? `${targets[0].name} dihapus` : `${targets.length} siswa dihapus`);
    } catch (e) {
      console.error("Error deleting students:", e);
      toast.error("Siswa belum terhapus. Periksa koneksi, lalu hapus lagi.");
    }
  };

  const count = students?.length ?? 0;
  const deleteName = toDelete.length === 1 ? toDelete[0].name : `${toDelete.length} siswa`;

  return (
    <>
      <div className="space-y-2">
        <Link
          href="/dashboard/students"
          className="-ml-2 inline-flex h-11 items-center gap-2 rounded-lg px-2 text-sm font-medium text-muted-foreground hover:text-foreground md:h-9"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden />
          Semua kelas
        </Link>
        <PageHeader
          title={`Siswa kelas ${className}`}
          description={
            students
              ? `${count} siswa: ${students.filter((s) => s.gender === "ikhwan").length} ikhwan, ${students.filter((s) => s.gender === "akhwat").length} akhwat`
              : "Memuat daftar siswa"
          }
          actions={
            <>
              <Button onClick={() => setPanel({ kind: "add" })} className="w-full sm:order-last sm:w-auto">
                <Plus aria-hidden />
                Tambah siswa
              </Button>
              <Button variant="outline" className="flex-1 sm:flex-none" onClick={() => setPanel({ kind: "bulk" })}>
                Tambah banyak
              </Button>
              <Button variant="outline" className="flex-1 sm:flex-none" onClick={() => setPanel({ kind: "nis" })} disabled={count === 0}>
                Isi NIS
              </Button>
            </>
          }
        />
      </div>

      {failed ? (
        <LoadError onRetry={load} />
      ) : students && count === 0 ? (
        <div className="rounded-xl border border-border bg-card">
          <EmptyState
            title="Belum ada siswa di kelas ini"
            description="Tambahkan satu per satu, atau tempel daftar dari Excel."
            action={<Button onClick={() => setPanel({ kind: "bulk" })}>Tempel dari Excel</Button>}
          />
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-[1fr_8.5rem] gap-3 sm:grid-cols-[20rem_10rem]">
            <Field id="student-search" label="Cari siswa">
              <Input
                id="student-search"
                type="search"
                placeholder="Nama atau NIS"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </Field>
            <Field id="student-gender" label="Kategori">
              <Select value={gender} onValueChange={setGender}>
                <SelectTrigger id="student-gender"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua</SelectItem>
                  <SelectItem value="ikhwan">Ikhwan</SelectItem>
                  <SelectItem value="akhwat">Akhwat</SelectItem>
                </SelectContent>
              </Select>
            </Field>
          </div>

          <StudentList
            students={visible}
            loading={!students}
            selectedIds={selected.map((s) => s.id)}
            onSelectionChange={setSelectedIds}
            onEdit={(student) => setPanel({ kind: "edit", student })}
            onDelegate={(student) => setPanel({ kind: "delegate", student })}
            onDelete={setToDelete}
            onClearFilters={() => {
              setSearch("");
              setGender("all");
            }}
          />
        </div>
      )}

      <StudentForm
        open={panel?.kind === "add" || panel?.kind === "edit"}
        student={panel?.kind === "edit" ? panel.student : undefined}
        defaultClassId={classId}
        onSubmit={saveStudent}
        onClose={closePanel}
        onDelegate={(student) => setPanel({ kind: "delegate", student })}
        onDelete={(student) => {
          closePanel();
          setToDelete([student]);
        }}
      />
      <DelegationDialog student={panel?.kind === "delegate" ? panel.student : null} onClose={closePanel} />
      <BulkStudentDialog open={panel?.kind === "bulk"} onClose={closePanel} onSuccess={load} defaultClassId={classId} />
      <BulkNISDialog open={panel?.kind === "nis"} onClose={closePanel} students={students ?? []} onSuccess={load} />

      <ConfirmDialog
        open={toDelete.length > 0}
        title={`Hapus ${deleteName}?`}
        description="Data siswa hilang dari absensi dan laporan. Tindakan ini tidak bisa dibatalkan."
        confirmLabel={toDelete.length === 1 ? "Hapus siswa" : `Hapus ${toDelete.length} siswa`}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete([])}
      />
    </>
  );
}

function StudentsContent() {
  const { role } = useAuth();
  const classParam = useSearchParams().get("kelas");
  const selected = AVAILABLE_CLASSES.find((c) => c.id === classParam);

  return (
    <AdminOnly>
      {role === "admin" && selected ? (
        <ClassStudents key={selected.id} classId={selected.id} className={selected.name} />
      ) : (
        <ClassPicker />
      )}
    </AdminOnly>
  );
}

export default function StudentsPage() {
  return (
    <Suspense fallback={null}>
      <StudentsContent />
    </Suspense>
  );
}
