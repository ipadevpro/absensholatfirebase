"use client";

import { useCallback, useEffect, useState } from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Field } from "@/components/shared/Field";
import { LoadError } from "@/components/shared/LoadError";
import { Notice } from "@/components/shared/Notice";
import { PageHeader } from "@/components/shared/PageHeader";
import { useAuth } from "@/contexts/AuthContext";
import { AVAILABLE_CLASSES } from "@/lib/constants";
import { getAttendanceStats } from "@/lib/db/reports";
import { MONTH_NAMES, classLabel, genderLabel } from "@/lib/labels";
import { cn } from "@/lib/utils";
import { AttendanceStats as StatsType } from "@/types";
import { AttendanceStats } from "./components/AttendanceStats";
import { ExportRangeDialog } from "./components/ExportRangeDialog";
import { ReportMetrics } from "./components/ReportMetrics";

const FIRST_YEAR = 2023;

export default function ReportsPage() {
  const { role, profile } = useAuth();
  const isCoordinator = role === "coordinator";
  const supervisorClasses: string[] = role === "supervisor" ? profile?.classes || [] : [];
  const classes =
    role === "supervisor" ? AVAILABLE_CLASSES.filter((c) => supervisorClasses.includes(c.id)) : AVAILABLE_CLASSES;

  const now = new Date();
  const [chosenClass, setChosenClass] = useState<string | null>(null);
  const [chosenGender, setChosenGender] = useState("ikhwan");
  const [month, setMonth] = useState(String(now.getMonth() + 1));
  const [year, setYear] = useState(String(now.getFullYear()));
  const [showExport, setShowExport] = useState(false);
  const [result, setResult] = useState<{ key: string; stats: StatsType[] } | null>(null);
  const [failedKey, setFailedKey] = useState<string | null>(null);

  const classId: string | undefined = isCoordinator ? profile?.classId : chosenClass ?? classes[0]?.id;
  const gender: string = isCoordinator ? profile?.gender ?? "ikhwan" : chosenGender;
  const key = role && classId ? [classId, gender, year, month].join("_") : null;

  const load = useCallback(() => {
    if (!key || !classId) return () => {};
    let cancelled = false;
    setFailedKey(null);
    getAttendanceStats(classId, gender, parseInt(year), parseInt(month))
      .then((stats) => !cancelled && setResult({ key, stats }))
      .catch((e) => {
        console.error("Error fetching stats:", e);
        if (!cancelled) setFailedKey(key);
      });
    return () => {
      cancelled = true;
    };
  }, [key, classId, gender, year, month]);

  useEffect(() => load(), [load]);

  const loading = result?.key !== key;
  // Tanpa satu pun hari terabsen semua nilai menjadi 0; itu "belum ada data", bukan nilai E
  const stats = !loading && result ? result.stats.filter((s) => s.totalPrayers > 0) : [];

  if (role === "supervisor" && classes.length === 0) {
    return (
      <>
        <PageHeader title="Laporan" />
        <Notice title="Belum ada kelas binaan">Minta admin sekolah menambahkan kelas binaan ke akun ini.</Notice>
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Laporan"
        description={
          classId
            ? `Kelas ${classLabel(classId)} ${genderLabel(gender)} · ${MONTH_NAMES[parseInt(month) - 1]} ${year}`
            : undefined
        }
        actions={
          <Button onClick={() => setShowExport(true)} disabled={!classId}>
            <Download aria-hidden />
            Unduh Excel
          </Button>
        }
      />

      <div className={cn("grid grid-cols-2 gap-3", isCoordinator ? "sm:max-w-sm" : "sm:grid-cols-4")}>
        {!isCoordinator && (
          <>
            <Field id="report-class" label="Kelas">
              <Select value={classId ?? ""} onValueChange={setChosenClass}>
                <SelectTrigger id="report-class">
                  <SelectValue placeholder="Pilih kelas" />
                </SelectTrigger>
                <SelectContent>
                  {classes.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field id="report-gender" label="Kategori">
              <Select value={gender} onValueChange={setChosenGender}>
                <SelectTrigger id="report-gender">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ikhwan">Ikhwan</SelectItem>
                  <SelectItem value="akhwat">Akhwat</SelectItem>
                </SelectContent>
              </Select>
            </Field>
          </>
        )}
        <Field id="report-month" label="Bulan">
          <Select value={month} onValueChange={setMonth}>
            <SelectTrigger id="report-month">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {MONTH_NAMES.map((name, i) => (
                <SelectItem key={name} value={String(i + 1)}>{name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field id="report-year" label="Tahun">
          <Select value={year} onValueChange={setYear}>
            <SelectTrigger id="report-year">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Array.from({ length: now.getFullYear() - FIRST_YEAR + 2 }, (_, i) => FIRST_YEAR + i).map((y) => (
                <SelectItem key={y} value={String(y)}>{y}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </div>

      {failedKey === key && key ? (
        <LoadError onRetry={load} />
      ) : (
        <>
          <ReportMetrics stats={stats} loading={loading} />
          <AttendanceStats stats={stats} loading={loading} />
        </>
      )}

      <ExportRangeDialog
        open={showExport}
        onOpenChange={setShowExport}
        userRole={role}
        userClassId={classId}
        userGender={gender}
        supervisorClasses={supervisorClasses}
      />
    </>
  );
}
