"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Sheet, SheetBody, SheetFooter } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { Field } from "@/components/shared/Field";
import { bulkUpdateStudentNIS } from "@/lib/db/students";
import { cn } from "@/lib/utils";
import { Student } from "@/types";

interface MatchedItem {
  excelName: string;
  nis: string;
  student: Student | null;
  status: "matched" | "not_found";
}

interface BulkNISDialogProps {
  open: boolean;
  onClose: () => void;
  students: Student[];
  onSuccess: () => void;
}

export function BulkNISDialog({ open, onClose, students, onSuccess }: BulkNISDialogProps) {
  const [pasteContent, setPasteContent] = useState("");
  const [previewList, setPreviewList] = useState<MatchedItem[]>([]);
  const [problem, setProblem] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const normalizeName = (name: string) => {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "")
      .trim();
  };

  const handleProcessPaste = () => {
    if (!pasteContent.trim()) {
      setProblem("Tempel kolom NIS dan nama dari Excel.");
      return;
    }

    setProblem(null);
    try {
      const lines = pasteContent
        .trim()
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean);

      const items: MatchedItem[] = [];

      lines.forEach((line) => {
        // Split by tab (Excel default) or semicolon/comma
        const parts = line.split(/\t|;|,/).map((p) => p.trim());
        if (parts.length < 2) return;

        let nis = "";
        let name = "";

        // Auto-detect which column is NIS (numeric or starts with digits) vs Name
        const isPart0Nis = /^[0-9A-Za-z_-]{3,20}$/.test(parts[0]) && /\d/.test(parts[0]);
        const isPart1Nis = /^[0-9A-Za-z_-]{3,20}$/.test(parts[1]) && /\d/.test(parts[1]);

        if (isPart0Nis && !isPart1Nis) {
          nis = parts[0];
          name = parts[1];
        } else if (isPart1Nis && !isPart0Nis) {
          name = parts[0];
          nis = parts[1];
        } else {
          // Default: column 1 = NIS, column 2 = Name
          nis = parts[0];
          name = parts[1];
        }

        const normExcelName = normalizeName(name);

        // Find match in student list
        // Nama persis didahulukan, supaya "Ahmad" tidak mengambil NIS milik "Ahmad Fauzi"
        const matchedStudent = !normExcelName
          ? undefined
          : students.find((s) => normalizeName(s.name) === normExcelName) ??
            students.find((s) => {
              const normStudName = normalizeName(s.name);
              return normStudName.includes(normExcelName) || normExcelName.includes(normStudName);
            });

        items.push({
          excelName: name,
          nis,
          student: matchedStudent || null,
          status: matchedStudent ? "matched" : "not_found",
        });
      });

      if (items.length === 0) {
        setPreviewList([]);
        setProblem("Data perlu dua kolom: NIS dan nama. Salin keduanya dari Excel, lalu tempel lagi.");
        return;
      }

      setPreviewList(items);
    } catch (err: any) {
      console.error("Error parsing NIS data:", err);
      setProblem("Data belum bisa dibaca. Salin ulang dari Excel, lalu tempel lagi.");
    }
  };

  const handleApplyUpdates = async () => {
    const validMatches = previewList.filter(
      (item) => item.status === "matched" && item.student
    );


    setIsSaving(true);
    try {
      const updates = validMatches.map((item) => ({
        id: item.student!.id,
        nis: item.nis,
      }));

      const count = await bulkUpdateStudentNIS(updates);

      toast.success(`NIS ${count} siswa disimpan`);
      onSuccess();
      onClose();
      setPasteContent("");
      setPreviewList([]);
    } catch (err: any) {
      console.error("Error updating NIS:", err);
      setProblem("NIS belum tersimpan. Periksa koneksi, lalu simpan lagi.");
    } finally {
      setIsSaving(false);
    }
  };

  const matchedCount = previewList.filter((i) => i.status === "matched").length;
  const notFoundCount = previewList.filter((i) => i.status === "not_found").length;

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => !next && !isSaving && onClose()}
      title="Isi NIS dari Excel"
      description="NIS dipasangkan otomatis dengan nama siswa di kelas ini."
      className="sm:max-w-xl"
    >
      <SheetBody>
        <Field id="nis-paste" label="Kolom NIS dan nama" hint="Urutan kolom bebas." error={problem}>
          <Textarea
            id="nis-paste"
            value={pasteContent}
            onChange={(e) => {
              setPasteContent(e.target.value);
              setPreviewList([]);
              setProblem(null);
            }}
            placeholder={"212207001\tAhmad Fauzi\n212207002\tBudi Santoso"}
            aria-invalid={!!problem}
            aria-describedby={problem ? "nis-paste-error" : "nis-paste-hint"}
            className="h-40"
          />
        </Field>

        {previewList.length > 0 && (
          <section aria-label="Hasil pencocokan" className="space-y-3">
            <p aria-live="polite" className="text-sm">
              <span className="font-semibold">{matchedCount} cocok</span>
              {notFoundCount > 0 && <span className="text-amber-800">, {notFoundCount} tidak ditemukan dan akan dilewati</span>}
            </p>
            <ul className="divide-y divide-border rounded-xl border border-border">
              {previewList.map((item, idx) => (
                <li key={idx} className="flex items-baseline justify-between gap-4 px-4 py-2.5 text-sm">
                  <span className="min-w-0">
                    <span className={cn("block font-medium", !item.student && "text-amber-800")}>
                      {item.student ? item.student.name : item.excelName || "Tanpa nama"}
                    </span>
                    {(!item.student || item.student.name !== item.excelName) && (
                      <span className="block text-muted-foreground">
                        {item.student ? `Di Excel: ${item.excelName}` : "Tidak ditemukan di kelas ini"}
                      </span>
                    )}
                  </span>
                  <span className="shrink-0 tabular-nums">{item.nis}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </SheetBody>
      <SheetFooter>
        <Button variant="outline" onClick={onClose} disabled={isSaving}>Batal</Button>
        {matchedCount > 0 ? (
          <Button onClick={handleApplyUpdates} disabled={isSaving}>
            {isSaving && <Loader2 className="animate-spin" />}
            Simpan {matchedCount} NIS
          </Button>
        ) : (
          <Button onClick={handleProcessPaste}>Cocokkan nama</Button>
        )}
      </SheetFooter>
    </Sheet>
  );
}
