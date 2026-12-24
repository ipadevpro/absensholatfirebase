"use client";

import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SheetBody, SheetFooter } from "@/components/ui/sheet";
import { Field } from "@/components/shared/Field";
import { PasswordInput } from "@/components/shared/PasswordInput";
import { isEmail, isPassword, isRequired, useForm } from "@/hooks/useForm";
import { AVAILABLE_CLASSES } from "@/lib/constants";
import { Gender } from "@/types";

export interface CoordinatorData {
  name: string;
  email: string;
  password: string;
  classId: string;
  gender: Gender;
}

interface CoordinatorFormProps {
  onSubmit: (data: CoordinatorData) => void;
  onCancel: () => void;
  isLoading: boolean;
  error: string | null;
}

export default function CoordinatorForm({ onSubmit, onCancel, isLoading, error }: CoordinatorFormProps) {
  const form = useForm(
    { name: "", classId: "", gender: "", email: "", password: "" },
    {
      name: isRequired("Isi nama koordinator."),
      classId: isRequired("Pilih kelas yang diabsen."),
      gender: isRequired("Pilih kategori."),
      email: isEmail,
      password: isPassword,
    }
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.validate()) return;
    const { name, email, password, classId, gender } = form.values;
    onSubmit({ name: name.trim(), email: email.trim(), password, classId, gender: gender as Gender });
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
      <SheetBody>
        <Field id="name" label="Nama lengkap" error={form.errors.name}>
          <Input {...form.input("name")} autoComplete="off" />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field id="classId" label="Kelas" error={form.errors.classId}>
            <Select value={form.values.classId} onValueChange={(v) => form.set("classId", v)}>
              <SelectTrigger {...form.aria("classId")}><SelectValue placeholder="Pilih kelas" /></SelectTrigger>
              <SelectContent>
                {AVAILABLE_CLASSES.map((c) => (
                  <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field id="gender" label="Kategori" error={form.errors.gender}>
            <Select value={form.values.gender} onValueChange={(v) => form.set("gender", v)}>
              <SelectTrigger {...form.aria("gender")}><SelectValue placeholder="Pilih kategori" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ikhwan">Ikhwan</SelectItem>
                <SelectItem value="akhwat">Akhwat</SelectItem>
              </SelectContent>
            </Select>
          </Field>
        </div>
        <Field id="email" label="Email" error={form.errors.email}>
          <Input {...form.input("email")} type="email" autoComplete="off" placeholder="nama@sekolah.sch.id" />
        </Field>
        <Field id="password" label="Password" error={form.errors.password} hint="Minimal 6 karakter. Catat dan berikan ke koordinator.">
          <PasswordInput {...form.input("password")} defaultVisible autoComplete="new-password" />
        </Field>
        {error && <p role="alert" className="text-sm font-medium text-destructive">{error}</p>}
      </SheetBody>
      <SheetFooter>
        <Button type="button" variant="outline" onClick={onCancel}>Batal</Button>
        <Button type="submit" disabled={isLoading}>
          {isLoading && <Loader2 className="animate-spin" />}
          Buat akun
        </Button>
      </SheetFooter>
    </form>
  );
}
