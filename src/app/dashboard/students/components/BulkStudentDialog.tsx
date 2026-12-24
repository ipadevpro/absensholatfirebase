"use client";

import { useState } from "react";
import { Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetBody, SheetFooter } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { Field } from "@/components/shared/Field";
import { AVAILABLE_CLASSES } from "@/lib/constants";
import { addStudent } from "@/lib/db/students";
import { Gender } from "@/types";

interface BulkStudentRow {
  id: string;
  nis?: string;
  name: string;
  classId: string;
  gender: Gender;
}

interface BulkStudentDialogProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  defaultClassId: string;
}

// Disimpan bertahap agar daftar panjang tidak membanjiri jaringan
const CHUNK_SIZE = 25;

const emptyRow = (classId: string): BulkStudentRow => ({
  id: Math.random().toString(),
  nis: "",
  name: "",
  classId,
  gender: "ikhwan",
});

export function BulkStudentDialog({ open, onClose, onSuccess, defaultClassId }: BulkStudentDialogProps) {
  const [mode, setMode] = useState<"table" | "paste">("paste");
  const [pasteContent, setPasteContent] = useState("");
  const [rows, setRows] = useState<BulkStudentRow[]>([emptyRow(defaultClassId)]);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const addRow = () => {
    setRows([...rows, emptyRow(defaultClassId)]);
  };

  const removeRow = (id: string) => {
    if (rows.length === 1) return;
    setRows(rows.filter((row) => row.id !== id));
  };

  const updateRow = (id: string, field: keyof BulkStudentRow, value: string) => {
    setError(null);
    setRows(
      rows.map((row) => (row.id === id ? { ...row, [field]: value } : row))
    );
  };

  const handlePasteProcess = () => {
    if (!pasteContent.trim()) {
      setError("Tempel daftar siswa dari Excel.");
      return;
    }

    const lines = pasteContent.trim().split("\n");
    const newRows: BulkStudentRow[] = lines.map(line => {
      // Split by tab (Excel default) or comma
      const parts = line.split(/\t|,/).map(p => p.trim());
      
      let nis = "";
      let name = "";
      let classInput = "";
      let genderInput = "";

      if (parts.length >= 4) {
        if (/^[0-9A-Za-z_-]{3,20}$/.test(parts[0]) && /\d/.test(parts[0])) {
          nis = parts[0];
          name = parts[1];
          classInput = parts[2]?.toLowerCase().replace("-", "") || "";
          genderInput = parts[3]?.toLowerCase() || "";
        } else {
          name = parts[0];
          nis = parts[1];
          classInput = parts[2]?.toLowerCase().replace("-", "") || "";
          genderInput = parts[3]?.toLowerCase() || "";
        }
      } else {
        name = parts[0] || "";
        classInput = parts[1]?.toLowerCase().replace("-", "") || "";
        genderInput = parts[2]?.toLowerCase() || "";
      }

      // Try to match classId
      const classMatch = AVAILABLE_CLASSES.find(c => 
        c.id === classInput || c.name.toLowerCase().replace("-", "") === classInput
      );

      // Try to match gender
      let gender: Gender = "ikhwan";
      if (genderInput.includes("p") || genderInput.includes("akh") || genderInput.includes("fem")) {
        gender = "akhwat";
      }

      return {
        id: Math.random().toString(),
        nis: nis || undefined,
        name,
        classId: classMatch?.id || defaultClassId || "",
        gender
      };
    });

    setRows(newRows);
    setMode("table");
    setPasteContent("");
  };

  const reset = () => {
    setMode("paste");
    setRows([emptyRow(defaultClassId)]);
    setError(null);
  };

  const handleSave = async () => {
    const incomplete = rows.find((row) => !row.name.trim() || !row.classId);
    if (incomplete) {
      setError("Isi nama dan kelas di setiap baris, atau hapus baris yang kosong.");
      document.getElementById(`${incomplete.id}-name`)?.focus();
      return;
    }

    setIsSaving(true);
    setError(null);
    // Baris yang gagal ditinggal di daftar, jadi menyimpan ulang tidak menggandakan yang sudah masuk
    const failedRows: BulkStudentRow[] = [];
    for (let i = 0; i < rows.length; i += CHUNK_SIZE) {
      const chunk = rows.slice(i, i + CHUNK_SIZE);
      const results = await Promise.allSettled(
        chunk.map((row) =>
          addStudent({
            name: row.name.trim(),
            nis: row.nis?.trim() || undefined,
            classId: row.classId,
            gender: row.gender,
          })
        )
      );
      results.forEach((result, j) => result.status === "rejected" && failedRows.push(chunk[j]));
    }
    setIsSaving(false);

    const savedCount = rows.length - failedRows.length;
    if (savedCount > 0) {
      onSuccess();
      toast.success(`${savedCount} siswa ditambahkan`);
    }
    if (failedRows.length > 0) {
      setRows(failedRows);
      setError(`${failedRows.length} siswa belum tersimpan. Periksa koneksi, lalu simpan lagi.`);
      return;
    }
    reset();
    onClose();
  };

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => !next && !isSaving && onClose()}
      title="Tambah banyak siswa"
      description={mode === "paste" ? "Salin daftar dari Excel, lalu tempel di sini." : `Periksa ${rows.length} siswa sebelum disimpan.`}
      className={mode === "paste" ? "sm:max-w-xl" : "sm:max-w-3xl"}
    >
      <SheetBody>
        {mode === "paste" ? (
          <Field
            id="student-paste"
            label="Daftar siswa"
            hint="Urutan kolom: nama, kelas, kategori (L/P atau Ikhwan/Akhwat). NIS boleh ditambahkan di depan nama."
            error={error}
          >
            <Textarea
              id="student-paste"
              value={pasteContent}
              onChange={(e) => {
                setPasteContent(e.target.value);
                setError(null);
              }}
              placeholder={"Ahmad Fauzi\t7-A\tIkhwan\nSiti Aisyah\t7-A\tAkhwat"}
              aria-invalid={!!error}
              aria-describedby={error ? "student-paste-error" : "student-paste-hint"}
              className="h-56"
            />
          </Field>
        ) : (
          <>
            <ul className="space-y-4 sm:space-y-2">
              {rows.map((row, index) => (
                <li
                  key={row.id}
                  className="grid grid-cols-2 items-end gap-2 border-b border-border pb-4 sm:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_6rem_7.5rem_auto] sm:border-0 sm:pb-0"
                >
                  <CellLabel id={`${row.id}-name`} label="Nama" index={index} className="col-span-2 sm:col-span-1">
                    <Input id={`${row.id}-name`} value={row.name} onChange={(e) => updateRow(row.id, "name", e.target.value)} autoComplete="off" />
                  </CellLabel>
                  <CellLabel id={`${row.id}-nis`} label="NIS (opsional)" index={index} className="col-span-2 sm:col-span-1">
                    <Input id={`${row.id}-nis`} value={row.nis || ""} onChange={(e) => updateRow(row.id, "nis", e.target.value)} inputMode="numeric" autoComplete="off" />
                  </CellLabel>
                  <CellLabel id={`${row.id}-class`} label="Kelas" index={index}>
                    <Select value={row.classId} onValueChange={(v) => updateRow(row.id, "classId", v)}>
                      <SelectTrigger id={`${row.id}-class`}><SelectValue placeholder="Pilih" /></SelectTrigger>
                      <SelectContent>
                        {AVAILABLE_CLASSES.map((c) => (
                          <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </CellLabel>
                  <CellLabel id={`${row.id}-gender`} label="Kategori" index={index}>
                    <Select value={row.gender} onValueChange={(v) => updateRow(row.id, "gender", v)}>
                      <SelectTrigger id={`${row.id}-gender`}><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ikhwan">Ikhwan</SelectItem>
                        <SelectItem value="akhwat">Akhwat</SelectItem>
                      </SelectContent>
                    </Select>
                  </CellLabel>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => removeRow(row.id)}
                    disabled={rows.length === 1}
                    aria-label={`Hapus baris ${index + 1}`}
                    className="col-span-2 text-destructive hover:bg-destructive/10 hover:text-destructive sm:col-span-1"
                  >
                    Hapus
                  </Button>
                </li>
              ))}
            </ul>
            <Button type="button" variant="outline" onClick={addRow}>
              <Plus aria-hidden />
              Tambah baris
            </Button>
            {error && <p role="alert" className="text-sm font-medium text-destructive">{error}</p>}
          </>
        )}
      </SheetBody>
      <SheetFooter>
        {mode === "paste" ? (
          <>
            <Button variant="outline" onClick={() => { setError(null); setMode("table"); }}>Ketik manual</Button>
            <Button onClick={handlePasteProcess}>Periksa daftar</Button>
          </>
        ) : (
          <>
            <Button variant="outline" onClick={reset} disabled={isSaving}>Tempel ulang</Button>
            <Button onClick={handleSave} disabled={isSaving}>
              {isSaving && <Loader2 className="animate-spin" />}
              Simpan {rows.length} siswa
            </Button>
          </>
        )}
      </SheetFooter>
    </Sheet>
  );
}

/** Label terlihat di setiap baris pada ponsel, dan hanya di baris pertama pada layar lebar. */
function CellLabel({
  id,
  label,
  index,
  className,
  children,
}: {
  id: string;
  label: string;
  index: number;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={className}>
      <label htmlFor={id} className={index === 0 ? "mb-1.5 block text-sm font-medium" : "mb-1.5 block text-sm font-medium sm:sr-only"}>
        {label}
      </label>
      {children}
    </div>
  );
}
