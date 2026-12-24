import { useState } from "react";

type Validators<T> = Partial<Record<keyof T, (value: string) => string | null>>;

/**
 * Formulir teks sederhana: format diperiksa saat blur, wajib isi diperiksa saat kirim,
 * dan pesan galat hilang begitu isian diubah.
 */
export function useForm<T extends { [K in keyof T]: string }>(initial: T, validators: Validators<T>) {
  const [values, setValues] = useState<T>(initial);
  const [errors, setErrors] = useState<Partial<Record<keyof T, string | null>>>({});

  const set = (key: keyof T, value: string) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: null }));
  };

  const validate = (): boolean => {
    const next: Partial<Record<keyof T, string | null>> = {};
    let first: string | null = null;
    for (const key of Object.keys(validators) as (keyof T & string)[]) {
      const message = validators[key]?.(values[key]) ?? null;
      next[key] = message;
      if (message && !first) first = key;
    }
    setErrors(next);
    if (first) document.getElementById(first)?.focus();
    return !first;
  };

  const aria = (key: keyof T & string) => ({
    id: key,
    "aria-invalid": !!errors[key],
    "aria-describedby": errors[key] ? `${key}-error` : undefined,
  });

  const input = (key: keyof T & string) => ({
    ...aria(key),
    value: values[key] as string,
    onChange: (e: { target: { value: string } }) => set(key, e.target.value),
    onBlur: () => {
      if (values[key]) setErrors((prev) => ({ ...prev, [key]: validators[key]?.(values[key]) ?? null }));
    },
  });

  return { values, errors, set, validate, aria, input };
}

export const isRequired = (message: string) => (value: string) => (value.trim() ? null : message);
export const isEmail = (value: string) =>
  /^\S+@\S+\.\S+$/.test(value.trim()) ? null : "Tulis email lengkap, misalnya nama@sekolah.sch.id.";
export const isPassword = (value: string) => (value.length >= 6 ? null : "Password perlu minimal 6 karakter.");

/** Pesan Firebase berbahasa Inggris diterjemahkan menjadi langkah yang bisa dilakukan admin. */
export function accountErrorMessage(message?: string): string {
  if (message && /already in use|already exists|email-already/i.test(message)) {
    return "Email ini sudah dipakai akun lain. Gunakan email lain.";
  }
  if (message && /email.*(improperly|invalid)|invalid-email/i.test(message)) {
    return "Email belum bisa dipakai. Periksa penulisannya.";
  }
  return "Akun belum bisa dibuat. Periksa koneksi, lalu coba lagi.";
}
