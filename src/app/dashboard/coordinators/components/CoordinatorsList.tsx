"use client";

import { useEffect, useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { createCoordinatorAccount } from "@/app/actions/coordinator";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { EmptyState } from "@/components/shared/EmptyState";
import { Field } from "@/components/shared/Field";
import { PageHeader } from "@/components/shared/PageHeader";
import { accountErrorMessage } from "@/hooks/useForm";
import { deleteCoordinator } from "@/lib/db/coordinators";
import { classLabel, genderLabel } from "@/lib/labels";
import { Coordinator } from "@/types";
import CoordinatorForm, { CoordinatorData } from "./CoordinatorForm";

interface CoordinatorsListProps {
  initialCoordinators: Coordinator[];
  loading?: boolean;
}

export default function CoordinatorsList({ initialCoordinators, loading = false }: CoordinatorsListProps) {
  const [coordinators, setCoordinators] = useState<Coordinator[]>(initialCoordinators);
  const [search, setSearch] = useState("");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<Coordinator | null>(null);

  useEffect(() => {
    setCoordinators(initialCoordinators);
  }, [initialCoordinators]);

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase().replace(/-/g, "");
    return coordinators
      .filter((c) => !term || c.name.toLowerCase().replace(/-/g, "").includes(term) || c.classId.includes(term))
      .sort((a, b) => a.classId.localeCompare(b.classId) || b.gender.localeCompare(a.gender) || a.name.localeCompare(b.name));
  }, [coordinators, search]);

  const openForm = () => {
    setError(null);
    setIsFormOpen(true);
  };

  const handleAdd = async (data: CoordinatorData) => {
    setIsSaving(true);
    setError(null);
    try {
      const result = await createCoordinatorAccount(data);
      if (!result.success || !result.uid) {
        setError(accountErrorMessage(result.error));
        return;
      }
      const { name, classId, gender } = data;
      setCoordinators((prev) => [...prev, { id: result.uid!, uid: result.uid!, name, classId, gender, createdAt: new Date() }]);
      setIsFormOpen(false);
      toast.success(`Akun ${name} dibuat`);
    } catch (err: any) {
      console.error("Failed to add coordinator", err);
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
      await deleteCoordinator(id);
      setCoordinators((prev) => prev.filter((c) => c.id !== id));
      toast.success(`${name} dihapus dari koordinator`);
    } catch (err) {
      console.error("Failed to delete coordinator", err);
      toast.error("Koordinator belum terhapus. Periksa koneksi, lalu hapus lagi.");
    }
  };

  const addButton = (
    <Button onClick={openForm}>
      <Plus aria-hidden />
      Tambah koordinator
    </Button>
  );

  return (
    <>
      <PageHeader
        title="Koordinator"
        description={loading ? "Siswa yang mengisi absensi kelasnya." : `${coordinators.length} siswa yang mengisi absensi kelasnya.`}
        actions={loading || coordinators.length > 0 ? addButton : undefined}
      />

      {!loading && coordinators.length === 0 ? (
        <div className="rounded-xl border border-border bg-card">
          <EmptyState title="Belum ada koordinator" description="Tambahkan satu untuk tiap kelas dan kategori." action={addButton} />
        </div>
      ) : (
        <div className="space-y-4">
          <Field id="coordinator-search" label="Cari koordinator" className="sm:max-w-xs">
            <Input
              id="coordinator-search"
              type="search"
              placeholder="Nama atau kelas"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </Field>
          <div className="rounded-xl border border-border bg-card">
            {!loading && visible.length === 0 ? (
              <EmptyState
                title="Tidak ada koordinator yang cocok"
                description="Coba nama atau kelas lain."
                action={<Button variant="outline" onClick={() => setSearch("")}>Hapus pencarian</Button>}
              />
            ) : (
              <ul aria-label="Daftar koordinator" className="divide-y divide-border">
                {loading
                  ? Array.from({ length: 8 }, (_, i) => (
                      <li key={i} className="flex h-16 items-center px-4 md:h-14"><Skeleton className="h-5 w-52" /></li>
                    ))
                  : visible.map((c) => (
                      <li key={c.id} className="flex items-center gap-4 py-2 pl-4 pr-2">
                        <div className="min-w-0 flex-1 sm:grid sm:grid-cols-[8rem_minmax(0,1fr)] sm:items-baseline sm:gap-4">
                          <p className="text-base font-medium leading-6 sm:order-last md:text-sm">{c.name}</p>
                          <p className="text-sm tabular-nums text-muted-foreground">
                            {classLabel(c.classId)} {genderLabel(c.gender)}
                          </p>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                          onClick={() => setToDelete(c)}
                          aria-label={`Hapus koordinator ${c.name}`}
                        >
                          Hapus
                        </Button>
                      </li>
                    ))}
              </ul>
            )}
          </div>
        </div>
      )}

      <Sheet open={isFormOpen} onOpenChange={setIsFormOpen} title="Tambah koordinator">
        <CoordinatorForm onSubmit={handleAdd} onCancel={() => setIsFormOpen(false)} isLoading={isSaving} error={error} />
      </Sheet>

      <ConfirmDialog
        open={!!toDelete}
        title={`Hapus koordinator ${toDelete?.name ?? ""}?`}
        description={`Akun ini tidak bisa lagi mengisi absensi kelas ${classLabel(toDelete?.classId)}. Absensi yang sudah tersimpan tetap ada.`}
        confirmLabel="Hapus koordinator"
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </>
  );
}
