"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Field } from "@/components/shared/Field";
import { updateAttendanceStartDate } from "@/lib/db/settings";

export function StartDateSettings({ initialDate }: { initialDate?: string }) {
  const [date, setDate] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (initialDate !== undefined) setDate(initialDate);
  }, [initialDate]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await updateAttendanceStartDate(date);
      toast.success("Tanggal mulai absensi disimpan");
    } catch (err) {
      console.error("Error saving start date:", err);
      toast.error("Tanggal mulai belum tersimpan. Periksa koneksi, lalu simpan lagi.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section aria-labelledby="tanggal-mulai" className="rounded-xl border border-border bg-card p-5">
      <h2 id="tanggal-mulai" className="text-lg font-semibold">Tanggal mulai absensi</h2>
      <p className="mt-1 max-w-prose text-base text-muted-foreground md:text-sm">
        Jadwal sebelum tanggal ini tidak dihitung sebagai absensi yang terlewat.
      </p>
      <form onSubmit={save} className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
        <Field id="start-date" label="Mulai dari" className="sm:w-56">
          {initialDate === undefined ? (
            <Skeleton className="h-11 w-full md:h-10" />
          ) : (
            <Input id="start-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          )}
        </Field>
        <Button type="submit" disabled={isSaving || initialDate === undefined}>
          {isSaving && <Loader2 className="animate-spin" />}
          Simpan tanggal
        </Button>
      </form>
    </section>
  );
}
