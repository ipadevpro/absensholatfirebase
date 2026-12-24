"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { createCoordinatorAccount } from "@/app/actions/coordinator";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetBody, SheetFooter } from "@/components/ui/sheet";
import { Field } from "@/components/shared/Field";
import { PasswordInput } from "@/components/shared/PasswordInput";
import { accountErrorMessage, isEmail, isPassword, useForm } from "@/hooks/useForm";
import { classLabel, genderLabel } from "@/lib/labels";
import { Student } from "@/types";

interface DelegationDialogProps {
  student: Student | null;
  onClose: () => void;
}

export function DelegationDialog({ student, onClose }: DelegationDialogProps) {
  return (
    <Sheet
      open={!!student}
      onOpenChange={(next) => !next && onClose()}
      title={`Jadikan ${student?.name ?? "siswa"} koordinator`}
      description={
        student ? `Akun ini bisa mengisi absensi kelas ${classLabel(student.classId)} ${genderLabel(student.gender)}.` : undefined
      }
    >
      {student && <DelegationFields student={student} onClose={onClose} />}
    </Sheet>
  );
}

function DelegationFields({ student, onClose }: { student: Student; onClose: () => void }) {
  const form = useForm({ email: "", password: "" }, { email: isEmail, password: isPassword });
  const [isSaving, setIsSaving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.validate()) return;
    setIsSaving(true);
    setProblem(null);
    try {
      const result = await createCoordinatorAccount({
        name: student.name,
        email: form.values.email.trim(),
        password: form.values.password,
        classId: student.classId,
        gender: student.gender,
      });
      if (!result.success) {
        setProblem(accountErrorMessage(result.error));
        return;
      }
      toast.success(`${student.name} sekarang koordinator`);
      onClose();
    } catch (err: any) {
      setProblem(accountErrorMessage(err?.message));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
      <SheetBody>
        <Field id="email" label="Email" error={form.errors.email}>
          <Input {...form.input("email")} type="email" autoComplete="off" placeholder="nama@sekolah.sch.id" />
        </Field>
        <Field id="password" label="Password" error={form.errors.password} hint="Minimal 6 karakter. Catat dan berikan ke koordinator.">
          <PasswordInput {...form.input("password")} defaultVisible autoComplete="new-password" />
        </Field>
        {problem && <p role="alert" className="text-sm font-medium text-destructive">{problem}</p>}
      </SheetBody>
      <SheetFooter>
        <Button type="button" variant="outline" onClick={onClose}>Batal</Button>
        <Button type="submit" disabled={isSaving}>
          {isSaving && <Loader2 className="animate-spin" />}
          Buat akun
        </Button>
      </SheetFooter>
    </form>
  );
}
