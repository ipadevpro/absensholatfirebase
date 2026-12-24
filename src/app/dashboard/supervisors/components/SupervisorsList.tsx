"use client";

import { useEffect, useState } from "react";
import { format } from "date-fns";
import { id as idLocale } from "date-fns/locale";
import { Loader2, Plus, Printer } from "lucide-react";
import { toast } from "sonner";
import { createSupervisorAccount, resetSupervisorPassword } from "@/app/actions/supervisor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetBody, SheetFooter } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { EmptyState } from "@/components/shared/EmptyState";
import { Field } from "@/components/shared/Field";
import { PageHeader } from "@/components/shared/PageHeader";
import { accountErrorMessage, isPassword, useForm } from "@/hooks/useForm";
import { AVAILABLE_CLASSES } from "@/lib/constants";
import { deleteSupervisor } from "@/lib/db/supervisors";
import { classLabel } from "@/lib/labels";
import { Supervisor } from "@/types";
import SupervisorForm, { SupervisorData } from "./SupervisorForm";

interface SupervisorsListProps {
  initialSupervisors: Supervisor[];
  loading?: boolean;
}

export default function SupervisorsList({ initialSupervisors, loading = false }: SupervisorsListProps) {
  const [supervisors, setSupervisors] = useState<Supervisor[]>(initialSupervisors);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<Supervisor | null>(null);
  const [toReset, setToReset] = useState<Supervisor | null>(null);

  useEffect(() => {
    setSupervisors(initialSupervisors);
  }, [initialSupervisors]);

  const handleAdd = async (data: SupervisorData) => {
    setIsSaving(true);
    setError(null);
    try {
      const result = await createSupervisorAccount(data);
      if (!result.success || !result.uid) {
        setError(accountErrorMessage(result.error));
        return;
      }
      const { name, email, password, classes } = data;
      setSupervisors((prev) => [
        ...prev,
        { id: result.uid!, uid: result.uid!, name, email, initialPassword: password, classes, createdAt: new Date() },
      ]);
      setIsFormOpen(false);
      toast.success(`Akun ${name} dibuat`);
    } catch (err: any) {
      console.error("Failed to add supervisor", err);
      setError(accountErrorMessage(err?.message));
    } finally {
      setIsSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    const { id, name } = toDelete;
    setToDelete(null);
    try {
      await deleteSupervisor(id);
      setSupervisors((prev) => prev.filter((s) => s.id !== id));
      toast.success(`${name} dihapus dari pembina`);
    } catch (err) {
      console.error("Failed to delete supervisor", err);
      toast.error("Pembina belum terhapus. Periksa koneksi, lalu hapus lagi.");
    }
  };

  const addButton = (
    <Button
      onClick={() => {
        setError(null);
        setIsFormOpen(true);
      }}
    >
      <Plus aria-hidden />
      Tambah pembina
    </Button>
  );

  return (
    <>
      <div className="space-y-6 print:hidden">
        <PageHeader
          title="Pembina"
          description="Guru yang memantau absensi dan mengunduh nilai kelas binaannya."
          actions={
            loading || supervisors.length > 0 ? (
              <>
                <Button variant="outline" onClick={() => window.print()} disabled={loading}>
                  <Printer aria-hidden />
                  Cetak akun
                </Button>
                {addButton}
              </>
            ) : undefined
          }
        />

        <div className="rounded-xl border border-border bg-card">
          {!loading && supervisors.length === 0 ? (
            <EmptyState title="Belum ada pembina" description="Tambahkan guru yang memantau absensi kelas." action={addButton} />
          ) : (
            <ul aria-label="Daftar pembina" className="divide-y divide-border">
              {loading
                ? Array.from({ length: 4 }, (_, i) => (
                    <li key={i} className="space-y-2 p-4">
                      <Skeleton className="h-5 w-48" />
                      <Skeleton className="h-5 w-64" />
                    </li>
                  ))
                : supervisors.map((s) => (
                    <SupervisorRow key={s.id} supervisor={s} onReset={() => setToReset(s)} onDelete={() => setToDelete(s)} />
                  ))}
            </ul>
          )}
        </div>
      </div>

      <Sheet open={isFormOpen} onOpenChange={setIsFormOpen} title="Tambah pembina">
        <SupervisorForm onSubmit={handleAdd} onCancel={() => setIsFormOpen(false)} isLoading={isSaving} error={error} />
      </Sheet>

      <Sheet
        open={!!toReset}
        onOpenChange={(open) => !open && setToReset(null)}
        title="Ganti password"
        description={toReset ? `Untuk ${toReset.name}. Password lama langsung tidak berlaku.` : undefined}
      >
        {toReset && (
          <ResetPasswordForm
            supervisor={toReset}
            onCancel={() => setToReset(null)}
            onSaved={(password) => {
              setSupervisors((prev) => prev.map((s) => (s.id === toReset.id ? { ...s, initialPassword: password } : s)));
              toast.success(`Password ${toReset.name} diganti`);
              setToReset(null);
            }}
          />
        )}
      </Sheet>

      <ConfirmDialog
        open={!!toDelete}
        title={`Hapus pembina ${toDelete?.name ?? ""}?`}
        description="Akun ini tidak bisa lagi membuka absensi dan laporan. Absensi yang sudah tersimpan tetap ada."
        confirmLabel="Hapus pembina"
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />

      {/* Lembar cetak: hanya muncul lewat window.print() */}
      <div className="hidden print:block w-full bg-white text-black p-6 font-sans">
        <div className="text-center border-b-2 border-black pb-3 mb-5">
          <h1 className="text-lg font-bold uppercase tracking-wider">SMP PGII 1 BANDUNG</h1>
          <h2 className="text-base font-bold mt-0.5">DAFTAR KREDENSIAL AKUN GURU PEMBINA</h2>
          <p className="text-xs text-gray-700 mt-0.5">Sistem Monitoring Absensi Sholat Berjamaah</p>
          <p className="text-[11px] text-gray-600 mt-1.5">
            Tanggal Cetak: {format(new Date(), "d MMMM yyyy HH:mm", { locale: idLocale })} WIB
          </p>
        </div>

        <table className="w-full border-collapse border border-black text-xs mb-5">
          <thead>
            <tr className="bg-gray-100 font-bold">
              <th className="border border-black p-2 text-center w-8">No</th>
              <th className="border border-black p-2 text-left">Nama Guru Pembina</th>
              <th className="border border-black p-2 text-left">Email Login</th>
              <th className="border border-black p-2 text-left">Password</th>
              <th className="border border-black p-2 text-left">Kelas Binaan</th>
            </tr>
          </thead>
          <tbody>
            {supervisors.map((s, idx) => (
              <tr key={s.id}>
                <td className="border border-black p-2 text-center align-middle">{idx + 1}</td>
                <td className="border border-black p-2 font-semibold align-middle">{s.name}</td>
                <td className="border border-black p-2 font-mono align-middle">{s.email || "-"}</td>
                <td className="border border-black p-2 font-mono font-bold align-middle">
                  {s.initialPassword || "(Belum di-reset)"}
                </td>
                <td className="border border-black p-2 align-middle">
                  {s.classes && s.classes.length > 0
                    ? s.classes.map(cId => AVAILABLE_CLASSES.find(c => c.id === cId)?.name || cId).join(", ")
                    : "-"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="text-[11px] text-gray-700 space-y-1 border-t border-gray-400 pt-3">
          <p className="font-bold">Informasi & Petunjuk:</p>
          <p>1. Informasi kredensial akun ini bersifat rahasia. Bagikan lembar/informasi ini hanya kepada guru pembina yang bersangkutan.</p>
          <p>2. Guru pembina dapat masuk ke aplikasi absensi sholat melalui peramban (browser) di ponsel atau komputer.</p>
          <p>3. Jika password berstatus &quot;(Belum di-reset)&quot;, Admin dapat melakukan reset password terlebih dahulu melalui menu Pembina di aplikasi.</p>
        </div>
      </div>
    </>
  );
}

function SupervisorRow({
  supervisor,
  onReset,
  onDelete,
}: {
  supervisor: Supervisor;
  onReset: () => void;
  onDelete: () => void;
}) {
  const [showPassword, setShowPassword] = useState(false);
  const { name, email, initialPassword, classes = [] } = supervisor;

  return (
    <li className="grid gap-x-6 gap-y-2 py-3 pl-4 pr-2 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
      <div className="min-w-0 space-y-1 pr-2">
        <p className="text-base font-semibold md:text-sm">{name}</p>
        <p className="break-words text-sm text-muted-foreground">{email || "Email belum tercatat"}</p>
        <p className="text-sm tabular-nums">
          {classes.length > 0 ? `Kelas ${classes.map(classLabel).join(", ")}` : "Belum ada kelas binaan"}
        </p>
        {initialPassword && showPassword && (
          <p className="text-sm">
            Password: <span className="select-all font-semibold">{initialPassword}</span>
          </p>
        )}
      </div>
      <div className="-ml-3 flex flex-wrap md:ml-0">
        {initialPassword && (
          <Button variant="ghost" size="sm" aria-pressed={showPassword} onClick={() => setShowPassword((v) => !v)}>
            {showPassword ? "Tutup password" : "Lihat password"}
          </Button>
        )}
        <Button variant="ghost" size="sm" onClick={onReset} aria-label={`Ganti password ${name}`}>
          Ganti password
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="text-destructive hover:bg-destructive/10 hover:text-destructive"
          onClick={onDelete}
          aria-label={`Hapus pembina ${name}`}
        >
          Hapus
        </Button>
      </div>
    </li>
  );
}

function ResetPasswordForm({
  supervisor,
  onCancel,
  onSaved,
}: {
  supervisor: Supervisor;
  onCancel: () => void;
  onSaved: (password: string) => void;
}) {
  const form = useForm({ newPassword: "" }, { newPassword: isPassword });
  const [isSaving, setIsSaving] = useState(false);
  const [failed, setFailed] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.validate()) return;
    setIsSaving(true);
    setFailed(false);
    try {
      const res = await resetSupervisorPassword(supervisor.uid, form.values.newPassword);
      if (res.success) onSaved(form.values.newPassword);
      else setFailed(true);
    } catch (err) {
      console.error("Error resetting password:", err);
      setFailed(true);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
      <SheetBody>
        <Field id="newPassword" label="Password baru" error={form.errors.newPassword} hint="Minimal 6 karakter. Tersimpan untuk lembar cetak akun.">
          <Input {...form.input("newPassword")} autoComplete="new-password" />
        </Field>
        <Button
          type="button"
          variant="outline"
          onClick={() => form.set("newPassword", `pembina${Math.floor(100 + Math.random() * 900)}`)}
        >
          Buat otomatis
        </Button>
        {failed && (
          <p role="alert" className="text-sm font-medium text-destructive">
            Password belum diganti. Periksa koneksi, lalu simpan lagi.
          </p>
        )}
      </SheetBody>
      <SheetFooter>
        <Button type="button" variant="outline" onClick={onCancel}>Batal</Button>
        <Button type="submit" disabled={isSaving}>
          {isSaving && <Loader2 className="animate-spin" />}
          Simpan password
        </Button>
      </SheetFooter>
    </form>
  );
}
