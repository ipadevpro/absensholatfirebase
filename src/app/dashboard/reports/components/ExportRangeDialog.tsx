"use client";

import { useState } from "react";
import { Download, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetBody, SheetFooter } from "@/components/ui/sheet";
import { Field } from "@/components/shared/Field";
import { AVAILABLE_CLASSES } from "@/lib/constants";
import { getRangeAttendanceData } from "@/lib/db/reports";
import { exportRangeReportToXLSX } from "@/lib/exportExcel";
import { MONTH_NAMES, classLabel, genderLabel } from "@/lib/labels";
import { cn } from "@/lib/utils";

interface ExportRangeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userRole: "admin" | "coordinator" | "supervisor" | null;
  userClassId?: string;
  userGender?: string;
  supervisorClasses?: string[];
}

type PresetKey = "ganjil" | "genap" | "year" | "current";

const PRESETS: { key: PresetKey; label: string; months: string }[] = [
  { key: "ganjil", label: "Semester ganjil", months: "Juli sampai Desember" },
  { key: "genap", label: "Semester genap", months: "Januari sampai Juni" },
  { key: "current", label: "Bulan ini", months: MONTH_NAMES[new Date().getMonth()] },
  { key: "year", label: "Satu tahun", months: "Januari sampai Desember" },
];

export function ExportRangeDialog({
  open,
  onOpenChange,
  userRole,
  userClassId = "",
  userGender = "ikhwan",
  supervisorClasses = [],
}: ExportRangeDialogProps) {
  const currentYear = new Date().getFullYear();
  const currentMonth = new Date().getMonth() + 1;

  // Initial state: default to current semester
  // Semester 1 (Ganjil): Jul (7) - Des (12)
  // Semester 2 (Genap): Jan (1) - Jun (6)
  const defaultIsGanjil = currentMonth >= 7;
  const [selectedPreset, setSelectedPreset] = useState<string>(defaultIsGanjil ? "ganjil" : "genap");
  const [startMonth, setStartMonth] = useState<number>(defaultIsGanjil ? 7 : 1);
  const [endMonth, setEndMonth] = useState<number>(defaultIsGanjil ? 12 : 6);
  const [year, setYear] = useState<number>(currentYear);

  // Scope state
  const [targetClassScope, setTargetClassScope] = useState<string>("all");
  const [targetGender, setTargetGender] = useState<string>("all");
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [problem, setProblem] = useState<string | null>(null);

  const applyPreset = (presetKey: PresetKey) => {
    setSelectedPreset(presetKey);
    if (presetKey === "ganjil") {
      setStartMonth(7);
      setEndMonth(12);
    } else if (presetKey === "genap") {
      setStartMonth(1);
      setEndMonth(6);
    } else if (presetKey === "year") {
      setStartMonth(1);
      setEndMonth(12);
    } else if (presetKey === "current") {
      setStartMonth(currentMonth);
      setEndMonth(currentMonth);
    }
  };

  const handleStartMonthChange = (valStr: string) => {
    const val = parseInt(valStr, 10);
    setStartMonth(val);
    setSelectedPreset("custom");
    if (val > endMonth) {
      setEndMonth(val);
    }
  };

  const handleEndMonthChange = (valStr: string) => {
    const val = parseInt(valStr, 10);
    setEndMonth(val);
    setSelectedPreset("custom");
    if (val < startMonth) {
      setStartMonth(val);
    }
  };

  const handleDownload = async () => {
    setIsExporting(true);
    setProblem(null);
    try {
      // 1. Determine target classes
      let classIds: string[] = [];
      let scopeTitle = "";

      if (userRole === "admin") {
        if (targetClassScope === "all") {
          classIds = AVAILABLE_CLASSES.map((c) => c.id);
          scopeTitle = "Seluruh Kelas SMP PGII 1 Bandung";
        } else {
          classIds = [targetClassScope];
          scopeTitle = `Kelas ${classLabel(targetClassScope)}`;
        }
      } else if (userRole === "supervisor") {
        const allowed = supervisorClasses.length > 0 ? supervisorClasses : AVAILABLE_CLASSES.map((c) => c.id);
        if (targetClassScope === "all") {
          classIds = allowed;
          scopeTitle = `Kelas Binaan (${allowed.map(classLabel).join(", ")})`;
        } else {
          classIds = [targetClassScope];
          scopeTitle = `Kelas ${classLabel(targetClassScope)}`;
        }
      } else {
        // Coordinator
        classIds = [userClassId];
        scopeTitle = `Kelas ${classLabel(userClassId)} (${userGender})`;
      }

      const genderParam = userRole === "coordinator" ? userGender : targetGender;

      const result = await getRangeAttendanceData({
        classIds,
        gender: genderParam,
        year,
        startMonth,
        endMonth,
      });

      if (result.monthlySummaries.length === 0 && result.dailyAttendances.length === 0) {
        setProblem("Belum ada absensi pada rentang ini. Pilih bulan, tahun, atau kelas lain.");
        return;
      }

      exportRangeReportToXLSX({
        title: scopeTitle,
        year,
        startMonth,
        endMonth,
        monthlySummaries: result.monthlySummaries,
        dailyAttendances: result.dailyAttendances,
        allDates: result.allDates,
      });

      toast.success("Laporan Excel diunduh");
      onOpenChange(false);
    } catch (err: any) {
      console.error("Export range error:", err);
      setProblem("Laporan belum bisa dibuat. Periksa koneksi, lalu unduh lagi.");
    } finally {
      setIsExporting(false);
    }
  };

  const scopeClasses =
    userRole === "supervisor" && supervisorClasses.length > 0
      ? AVAILABLE_CLASSES.filter((c) => supervisorClasses.includes(c.id))
      : AVAILABLE_CLASSES;

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => !isExporting && onOpenChange(next)}
      title="Unduh laporan Excel"
      description={
        userRole === "coordinator"
          ? `Kelas ${classLabel(userClassId)} ${genderLabel(userGender)}, nama urut abjad.`
          : "Satu sheet untuk tiap kelas, nama urut abjad."
      }
    >
      <SheetBody>
        <fieldset>
          <legend className="mb-1.5 text-sm font-medium">Rentang waktu</legend>
          <div className="grid grid-cols-2 gap-2">
            {PRESETS.map((p) => (
              <button
                key={p.key}
                type="button"
                aria-pressed={selectedPreset === p.key}
                onClick={() => applyPreset(p.key)}
                className={cn(
                  "min-h-[4rem] touch-manipulation rounded-lg border px-3 py-2 text-left transition-colors duration-150",
                  selectedPreset === p.key ? "border-primary bg-secondary ring-1 ring-primary" : "border-input hover:bg-accent"
                )}
              >
                <span className="block text-sm font-semibold">{p.label}</span>
                <span className="block text-xs text-muted-foreground">{p.months}</span>
              </button>
            ))}
          </div>
        </fieldset>

        <div className="grid grid-cols-2 gap-3">
          <Field id="export-start" label="Dari bulan">
            <Select value={String(startMonth)} onValueChange={handleStartMonthChange}>
              <SelectTrigger id="export-start"><SelectValue /></SelectTrigger>
              <SelectContent>
                {MONTH_NAMES.map((name, i) => (
                  <SelectItem key={name} value={String(i + 1)}>{name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field id="export-end" label="Sampai bulan">
            <Select value={String(endMonth)} onValueChange={handleEndMonthChange}>
              <SelectTrigger id="export-end"><SelectValue /></SelectTrigger>
              <SelectContent>
                {MONTH_NAMES.map((name, i) => (
                  <SelectItem key={name} value={String(i + 1)}>{name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field id="export-year" label="Tahun">
            <Select value={String(year)} onValueChange={(v) => setYear(parseInt(v, 10))}>
              <SelectTrigger id="export-year"><SelectValue /></SelectTrigger>
              <SelectContent>
                {Array.from({ length: 4 }, (_, i) => currentYear - 2 + i).map((y) => (
                  <SelectItem key={y} value={String(y)}>{y}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          {userRole !== "coordinator" && (
            <>
              <Field id="export-gender" label="Kategori">
                <Select value={targetGender} onValueChange={setTargetGender}>
                  <SelectTrigger id="export-gender"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Semua</SelectItem>
                    <SelectItem value="ikhwan">Ikhwan</SelectItem>
                    <SelectItem value="akhwat">Akhwat</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
              <Field id="export-class" label="Kelas" className="col-span-2">
                <Select value={targetClassScope} onValueChange={setTargetClassScope}>
                  <SelectTrigger id="export-class"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">
                      {userRole === "supervisor" ? "Semua kelas binaan" : "Semua kelas"} ({scopeClasses.length})
                    </SelectItem>
                    {scopeClasses.map((c) => (
                      <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            </>
          )}
        </div>

        <p className="text-sm text-muted-foreground">
          Nilai 0–100 dihitung dari jadwal yang sudah diabsen pada rentang ini. Haid dihitung hadir, dan ikhwan
          mendapat kolom khusus Jum&apos;at.
        </p>
        {problem && <p role="alert" className="text-sm font-medium text-destructive">{problem}</p>}
      </SheetBody>
      <SheetFooter>
        <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isExporting}>Batal</Button>
        <Button onClick={handleDownload} disabled={isExporting}>
          {isExporting ? <Loader2 className="animate-spin" /> : <Download aria-hidden />}
          {isExporting ? "Menyiapkan..." : "Unduh Excel"}
        </Button>
      </SheetFooter>
    </Sheet>
  );
}
