"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SheetBody, SheetFooter } from "@/components/ui/sheet";
import { Field } from "@/components/shared/Field";
import { PasswordInput } from "@/components/shared/PasswordInput";
import { isEmail, isPassword, isRequired, useForm } from "@/hooks/useForm";
import { AVAILABLE_CLASSES } from "@/lib/constants";

export interface SupervisorData {
  name: string;
  email: string;
  password: string;
  classes: string[];
}

interface SupervisorFormProps {
  onSubmit: (data: SupervisorData) => void;
  onCancel: () => void;
  isLoading: boolean;
  error: string | null;
}

const GRADES = Array.from(new Set(AVAILABLE_CLASSES.map((c) => c.id.charAt(0))));

export default function SupervisorForm({ onSubmit, onCancel, isLoading, error }: SupervisorFormProps) {
  const form = useForm(
    { name: "", email: "", password: "" },
    { name: isRequired("Isi nama pembina."), email: isEmail, password: isPassword }
  );
  const [classes, setClasses] = useState<string[]>([]);

  const toggle = (id: string) =>
    setClasses((prev) => (prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.validate()) return;
    const { name, email, password } = form.values;
    onSubmit({ name: name.trim(), email: email.trim(), password, classes });
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
      <SheetBody>
        <Field id="name" label="Nama lengkap" error={form.errors.name}>
          <Input {...form.input("name")} autoComplete="off" />
        </Field>
        <Field id="email" label="Email" error={form.errors.email}>
          <Input {...form.input("email")} type="email" autoComplete="off" placeholder="nama@sekolah.sch.id" />
        </Field>
        <Field id="password" label="Password" error={form.errors.password} hint="Minimal 6 karakter. Tersimpan untuk lembar cetak akun.">
          <PasswordInput {...form.input("password")} defaultVisible autoComplete="new-password" />
        </Field>
        <fieldset className="space-y-3">
          <legend className="text-sm font-medium">
            Kelas binaan <span className="font-normal text-muted-foreground">({classes.length} dipilih)</span>
          </legend>
          {GRADES.map((grade) => (
            <div key={grade} role="group" aria-label={`Kelas ${grade}`} className="grid grid-cols-5 gap-1.5">
              {AVAILABLE_CLASSES.filter((c) => c.id.startsWith(grade)).map((c) => (
                <label key={c.id} className="relative touch-manipulation">
                  <input type="checkbox" checked={classes.includes(c.id)} onChange={() => toggle(c.id)} className="peer absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed" />
                  <span className="flex h-11 select-none items-center justify-center rounded-lg border border-input text-sm font-medium tabular-nums transition-colors duration-100 peer-[:hover:not(:checked)]:bg-accent peer-checked:border-primary peer-checked:bg-primary peer-checked:text-primary-foreground peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 md:h-10">
                    {c.name}
                  </span>
                </label>
              ))}
            </div>
          ))}
        </fieldset>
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
