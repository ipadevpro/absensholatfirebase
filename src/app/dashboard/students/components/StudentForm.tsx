"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetBody, SheetFooter } from "@/components/ui/sheet";
import { Field } from "@/components/shared/Field";
import { isRequired, useForm } from "@/hooks/useForm";
import { AVAILABLE_CLASSES } from "@/lib/constants";
import { Gender, Student } from "@/types";

type StudentData = Omit<Student, "id" | "createdAt">;

interface StudentFormProps {
  open: boolean;
  student?: Student;
  defaultClassId: string;
  onSubmit: (data: StudentData) => Promise<boolean>;
  onClose: () => void;
  onDelegate: (student: Student) => void;
  onDelete: (student: Student) => void;
}

export function StudentForm({ open, onClose, student, ...rest }: StudentFormProps) {
  return (
    <Sheet
      open={open}
      onOpenChange={(next) => !next && onClose()}
      title={student ? `Ubah data ${student.name}` : "Tambah siswa"}
    >
      <StudentFields student={student} onClose={onClose} {...rest} />
    </Sheet>
  );
}

function StudentFields({
  student,
  defaultClassId,
  onSubmit,
  onClose,
  onDelegate,
  onDelete,
}: Omit<StudentFormProps, "open">) {
  const form = useForm(
    {
      name: student?.name ?? "",
      nis: student?.nis ?? "",
      classId: student?.classId ?? defaultClassId,
      gender: (student?.gender ?? "ikhwan") as string,
    },
    { name: isRequired("Isi nama siswa.") }
  );
  const [isSaving, setIsSaving] = useState(false);
  const [failed, setFailed] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.validate()) return;
    setIsSaving(true);
    setFailed(false);
    const ok = await onSubmit({
      name: form.values.name.trim(),
      // Saat mengubah, NIS kosong ditulis sebagai teks kosong supaya nomor lama benar-benar terhapus
      nis: form.values.nis.trim() || (student?.nis ? "" : undefined),
      classId: form.values.classId,
      gender: form.values.gender as Gender,
    });
    setIsSaving(false);
    setFailed(!ok);
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
      <SheetBody>
        <Field id="name" label="Nama lengkap" error={form.errors.name}>
          <Input {...form.input("name")} autoComplete="off" />
        </Field>
        <Field id="nis" label="NIS (opsional)">
          <Input {...form.input("nis")} inputMode="numeric" autoComplete="off" placeholder="212207001" />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field id="classId" label="Kelas">
            <Select value={form.values.classId} onValueChange={(v) => form.set("classId", v)}>
              <SelectTrigger id="classId"><SelectValue placeholder="Pilih kelas" /></SelectTrigger>
              <SelectContent>
                {AVAILABLE_CLASSES.map((c) => (
                  <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field id="gender" label="Kategori">
            <Select value={form.values.gender} onValueChange={(v) => form.set("gender", v)}>
              <SelectTrigger id="gender"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ikhwan">Ikhwan</SelectItem>
                <SelectItem value="akhwat">Akhwat</SelectItem>
              </SelectContent>
            </Select>
          </Field>
        </div>
        {failed && (
          <p role="alert" className="text-sm font-medium text-destructive">
            Data belum tersimpan. Periksa koneksi, lalu simpan lagi.
          </p>
        )}
        {student && (
          <div className="flex flex-col gap-2 border-t border-border pt-5 lg:hidden">
            <Button type="button" variant="outline" onClick={() => onDelegate(student)}>Jadikan koordinator</Button>
            <Button
              type="button"
              variant="ghost"
              className="text-destructive hover:bg-destructive/10 hover:text-destructive"
              onClick={() => onDelete(student)}
            >
              Hapus siswa
            </Button>
          </div>
        )}
      </SheetBody>
      <SheetFooter>
        <Button type="button" variant="outline" onClick={onClose}>Batal</Button>
        <Button type="submit" disabled={isSaving}>
          {isSaving && <Loader2 className="animate-spin" />}
          {student ? "Simpan perubahan" : "Tambah siswa"}
        </Button>
      </SheetFooter>
    </form>
  );
}
