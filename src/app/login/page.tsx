"use client";

import Image from "next/image";
import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/shared/Field";
import { PasswordInput } from "@/components/shared/PasswordInput";
import { Loader2 } from "lucide-react";

const WRONG_CREDENTIALS = {
  title: "Email atau password salah",
  help: "Periksa ejaannya, atau minta admin sekolah mengatur ulang password.",
};
const OFFLINE = {
  title: "Tidak ada koneksi internet",
  help: "Sambungkan perangkat ke internet, lalu coba lagi.",
};

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<typeof WRONG_CREDENTIALS | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const { login } = useAuth();
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    try {
      await login(email, password);
      router.push("/dashboard");
    } catch (err: any) {
      setError(err?.code === "auth/network-request-failed" ? OFFLINE : WRONG_CREDENTIALS);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-dvh flex-col bg-primary">
      <main className="flex flex-1 flex-col items-center justify-end sm:justify-center sm:p-6">
        <div className="flex flex-1 flex-col items-center justify-center px-6 py-10 text-center text-white sm:flex-none sm:py-8">
          <Image src="/icon-192.png" alt="" width={88} height={88} priority className="rounded-2xl" />
          <h1 className="mt-4 text-3xl font-semibold leading-tight tracking-tight">Absen Sholat</h1>
          <p className="mt-1 text-base text-white/85">SMP PGII 1 Bandung</p>
        </div>

        <div className="w-full rounded-t-2xl bg-card p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] sm:max-w-sm sm:rounded-2xl sm:pb-6">
          <p className="mb-5 text-base text-muted-foreground">Masuk ke sistem presensi ibadah harian</p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <Field id="email" label="Email">
              <Input
                id="email"
                type="email"
                inputMode="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError(null);
                }}
                required
                disabled={isLoading}
                autoComplete="username"
                autoCapitalize="none"
                aria-invalid={!!error}
                aria-describedby={error ? "login-error" : undefined}
                placeholder="nama@sekolah.sch.id"
              />
            </Field>

            <Field id="password" label="Password">
              <PasswordInput
                id="password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError(null);
                }}
                required
                minLength={6}
                disabled={isLoading}
                autoComplete="current-password"
                aria-invalid={!!error}
                aria-describedby={error ? "login-error" : undefined}
              />
            </Field>

            {error && (
              <div id="login-error" role="alert" className="text-sm text-destructive">
                <p className="font-semibold">{error.title}</p>
                <p>{error.help}</p>
              </div>
            )}

            <Button type="submit" size="lg" disabled={isLoading} className="w-full">
              {isLoading ? (
                <>
                  <Loader2 className="animate-spin" />
                  <span>Memproses...</span>
                </>
              ) : (
                <span>Masuk</span>
              )}
            </Button>
          </form>
        </div>
      </main>

      <footer className="bg-card px-6 pb-4 text-center text-xs text-muted-foreground sm:bg-transparent sm:pt-2 sm:text-white/80">
        Dikembangkan oleh Devi Saidulloh, S.Pd., Gr.
      </footer>
    </div>
  );
}
