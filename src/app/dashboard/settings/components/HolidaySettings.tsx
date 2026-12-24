"use client";

import { useEffect, useState } from "react";
import { format, parseISO } from "date-fns";
import { id as idLocale } from "date-fns/locale";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { EmptyState } from "@/components/shared/EmptyState";
import { Field } from "@/components/shared/Field";
import { updateHolidays } from "@/lib/db/settings";
import { Holiday } from "@/types";

const formatDay = (date: string) => format(parseISO(date), "d MMM yyyy", { locale: idLocale });

function holidayRange(h: Holiday): string {
  return h.endDate && h.endDate !== h.startDate
    ? `${formatDay(h.startDate)} – ${formatDay(h.endDate)}`
    : formatDay(h.startDate);
}

export function HolidaySettings({ initialHolidays }: { initialHolidays?: Holiday[] }) {
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [description, setDescription] = useState("");
  const [startError, setStartError] = useState<string | null>(null);
  const [endError, setEndError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [toDelete, setToDelete] = useState<Holiday | null>(null);
  const loading = initialHolidays === undefined;

  useEffect(() => {
    if (initialHolidays) setHolidays(initialHolidays);
  }, [initialHolidays]);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!start) {
      setStartError("Pilih tanggal mulai libur.");
      return;
    }
    if (end && end < start) {
      setEndError("Tanggal selesai harus sama dengan atau setelah tanggal mulai.");
      return;
    }
    const entry: Holiday = {
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      startDate: start,
      endDate: end || start,
      // Firestore menolak undefined, jadi keterangan hanya ditulis bila diisi
      ...(description.trim() ? { description: description.trim() } : {}),
    };
    const updated = [...holidays, entry].sort((a, b) => a.startDate.localeCompare(b.startDate));
    setIsSaving(true);
    try {
      await updateHolidays(updated);
      setHolidays(updated);
      setStart("");
      setEnd("");
      setDescription("");
      toast.success("Hari libur ditambahkan");
    } catch (err) {
      console.error("Error adding holiday:", err);
      toast.error("Hari libur belum tersimpan. Periksa koneksi, lalu tambahkan lagi.");
    } finally {
      setIsSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    const updated = holidays.filter((h) => h.id !== toDelete.id);
    setToDelete(null);
    try {
      await updateHolidays(updated);
      setHolidays(updated);
      toast.success("Hari libur dihapus");
    } catch (err) {
      console.error("Error deleting holiday:", err);
      toast.error("Hari libur belum terhapus. Periksa koneksi, lalu hapus lagi.");
    }
  };

  return (
    <section aria-labelledby="hari-libur" className="rounded-xl border border-border bg-card">
      <div className="p-5">
        <h2 id="hari-libur" className="text-lg font-semibold">Hari libur sekolah</h2>
        <p className="mt-1 max-w-prose text-base text-muted-foreground md:text-sm">
          Pada tanggal libur, koordinator tidak bisa mengisi absensi dan jadwalnya tidak dianggap terlewat.
        </p>
        <form onSubmit={add} noValidate className="mt-4 grid items-start gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1.5fr_auto]">
          <Field id="holiday-start" label="Mulai" error={startError}>
            <Input
              id="holiday-start"
              type="date"
              value={start}
              aria-invalid={!!startError}
              aria-describedby={startError ? "holiday-start-error" : undefined}
              onChange={(e) => {
                setStart(e.target.value);
                setStartError(null);
              }}
            />
          </Field>
          <Field id="holiday-end" label="Selesai (opsional)" error={endError}>
            <Input
              id="holiday-end"
              type="date"
              value={end}
              min={start}
              aria-invalid={!!endError}
              aria-describedby={endError ? "holiday-end-error" : undefined}
              onChange={(e) => {
                setEnd(e.target.value);
                setEndError(null);
              }}
            />
          </Field>
          <Field id="holiday-description" label="Keterangan (opsional)">
            <Input
              id="holiday-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Libur Idul Fitri"
            />
          </Field>
          <Button type="submit" disabled={isSaving || loading} className="sm:self-end lg:mt-[1.625rem] lg:self-start">
            {isSaving && <Loader2 className="animate-spin" />}
            Tambah libur
          </Button>
        </form>
      </div>

      <div className="border-t border-border">
        {loading ? (
          <div className="space-y-3 p-5">
            <Skeleton className="h-6 w-full" />
            <Skeleton className="h-6 w-full" />
          </div>
        ) : holidays.length === 0 ? (
          <EmptyState title="Belum ada hari libur" description="Tambahkan tanggal libur dengan formulir di atas." />
        ) : (
          <ul className="divide-y divide-border">
            {holidays.map((h) => (
              <li key={h.id} className="flex items-center justify-between gap-4 py-1.5 pl-5 pr-2">
                <p className="min-w-0 text-base md:text-sm">
                  <span className="font-semibold tabular-nums">{holidayRange(h)}</span>
                  {h.description && <span className="block text-muted-foreground sm:ml-3 sm:inline">{h.description}</span>}
                </p>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setToDelete(h)}
                  aria-label={`Hapus libur ${h.description || holidayRange(h)}`}
                  className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                >
                  Hapus
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <ConfirmDialog
        open={!!toDelete}
        title={`Hapus libur ${toDelete ? toDelete.description || holidayRange(toDelete) : ""}?`}
        description="Koordinator bisa mengisi absensi lagi pada tanggal tersebut, dan jadwal yang kosong akan dianggap terlewat."
        confirmLabel="Hapus libur"
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </section>
  );
}
