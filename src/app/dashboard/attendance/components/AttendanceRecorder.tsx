"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Check, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { LoadError } from "@/components/shared/LoadError";
import { StatusMap, markRemainingPresent, pendingEdits, readDraft, writeDraft } from "@/lib/attendance-draft";
import { statusOptionsFor } from "@/lib/attendance-status";
import { saveAttendanceRecord, scheduleKey, subscribeToAttendance } from "@/lib/db/attendance";
import { getHolidays, isHoliday } from "@/lib/db/settings";
import { getStudentsByClass } from "@/lib/db/students";
import { prayerLabel } from "@/lib/labels";
import { cn } from "@/lib/utils";
import { AttendanceStatus, Gender, PrayerType, Student } from "@/types";
import { AttendanceList } from "./AttendanceList";

interface AttendanceRecorderProps {
  classId: string;
  gender: Gender;
  date: string; // YYYY-MM-DD
  prayer: PrayerType;
  prayers: PrayerType[];
  onPrayerChange: (prayer: PrayerType) => void;
  onSaved?: () => void;
  locked?: boolean;
  loadingHolidays?: boolean;
  userRole?: string | null;
}

// Setiap hasil muat menyimpan kuncinya, sehingga data jadwal lama tidak pernah tampil sebagai jadwal baru
interface Keyed<T> {
  key: string;
  value: T;
}

export function AttendanceRecorder({
  classId,
  gender,
  date,
  prayer,
  prayers,
  onPrayerChange,
  onSaved,
  locked = false,
  loadingHolidays = false,
  userRole,
}: AttendanceRecorderProps) {
  const groupKey = `${classId}_${gender}`;
  const key = scheduleKey(date, classId, gender, prayer);

  const [students, setStudents] = useState<Keyed<Student[]> | null>(null);
  const [saved, setSaved] = useState<Keyed<StatusMap> | null>(null);
  const [draft, setDraft] = useState<Keyed<StatusMap>>({ key: "", value: {} });
  const [failedKey, setFailedKey] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [showMissing, setShowMissing] = useState(false);

  const studentList = useMemo(() => (students?.key === groupKey ? students.value : []), [students, groupKey]);
  const savedStatuses = useMemo(() => (saved?.key === key ? saved.value : {}), [saved, key]);
  const edits = useMemo(
    () => pendingEdits(savedStatuses, draft.key === key ? draft.value : {}),
    [savedStatuses, draft, key]
  );
  const statuses = useMemo(() => ({ ...savedStatuses, ...edits }), [savedStatuses, edits]);
  const failed = failedKey === groupKey;
  const loading = loadingHolidays || students?.key !== groupKey || saved?.key !== key;

  const total = studentList.length;
  const missing = studentList.filter((s) => !statuses[s.id]);
  const isDirty = Object.keys(edits).length > 0;
  const isStored = !isDirty && total > 0 && missing.length === 0;

  const loadStudents = useCallback(async () => {
    setFailedKey(null);
    try {
      const data = await getStudentsByClass(classId);
      return data.filter((s) => s.gender === gender);
    } catch (error) {
      console.error("Error fetching students:", error);
      return null;
    }
  }, [classId, gender]);

  const applyStudents = useCallback(
    (list: Student[] | null) => (list ? setStudents({ key: groupKey, value: list }) : setFailedKey(groupKey)),
    [groupKey]
  );

  useEffect(() => {
    let cancelled = false;
    loadStudents().then((list) => !cancelled && applyStudents(list));
    return () => {
      cancelled = true;
    };
  }, [loadStudents, applyStudents]);

  useEffect(() => {
    setDraft({ key, value: readDraft(key) });
    setShowMissing(false);
    return subscribeToAttendance(date, classId, gender, prayer, (next) => setSaved({ key, value: next }));
  }, [key, date, classId, gender, prayer]);

  useEffect(() => {
    if (!isDirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [isDirty]);

  const updateDraft = (value: StatusMap) => {
    setDraft({ key, value });
    writeDraft(key, value);
  };

  const handleStatusChange = (studentId: string, status: AttendanceStatus) =>
    updateDraft({ ...edits, [studentId]: status });

  const handleMarkRemaining = () => {
    const before = edits;
    const added = markRemainingPresent(studentList.map((s) => s.id), statuses);
    updateDraft({ ...edits, ...added });
    toast(`${Object.keys(added).length} siswa ditandai hadir`, {
      action: { label: "Urungkan", onClick: () => updateDraft(before) },
    });
  };

  const handleSave = async () => {
    if (missing.length > 0) {
      setShowMissing(true);
      const row = document.getElementById(`siswa-${missing[0].id}`);
      row?.scrollIntoView({ block: "center" });
      row?.querySelector("input")?.focus({ preventScroll: true });
      return;
    }

    setIsSaving(true);
    try {
      if (userRole === "coordinator" && isHoliday(date, await getHolidays())) {
        toast.error("Tanggal ini baru saja ditetapkan sebagai hari libur. Absensi tidak disimpan.");
        return;
      }
      await saveAttendanceRecord(date, classId, gender, prayer, statuses);
      setSaved({ key, value: statuses });
      updateDraft({});
      onSaved?.();
      toast.success(`Absensi ${prayerLabel(prayer)} disimpan`);
    } catch (error) {
      console.error("Error saving attendance:", error);
      toast.error("Absensi belum tersimpan. Isian masih ada, periksa koneksi lalu simpan lagi.");
    } finally {
      setIsSaving(false);
    }
  };

  const summary = statusOptionsFor(gender)
    .map((o) => ({ ...o, count: studentList.filter((s) => statuses[s.id] === o.value).length }))
    .filter((o) => o.count > 0);

  return (
    <div className="space-y-4">
      <div role="group" aria-label="Jadwal sholat" className="grid grid-cols-2 gap-1 rounded-xl bg-foreground/[0.07] p-1 sm:max-w-xs">
        {prayers.map((p) => {
          const isActive = p === prayer;
          return (
            <button
              key={p}
              type="button"
              aria-pressed={isActive}
              onClick={() => onPrayerChange(p)}
              className={cn(
                "h-11 touch-manipulation rounded-lg text-base font-semibold transition-colors duration-150 md:h-9 md:text-sm",
                isActive ? "bg-card text-primary" : "text-muted-foreground hover:text-foreground"
              )}
            >
              {prayerLabel(p)}
            </button>
          );
        })}
      </div>

      {failed ? (
        <LoadError onRetry={() => loadStudents().then(applyStudents)} />
      ) : (
        <AttendanceList
          students={studentList}
          studentStatuses={statuses}
          onStatusChange={handleStatusChange}
          gender={gender}
          loading={loading}
          disabled={locked || isSaving}
          showMissing={showMissing}
        />
      )}

      {!failed && !locked && (loading || total > 0) && (
        <div className="bottom-nav sticky z-20 -mx-4 border-t border-border bg-card p-3 px-4 md:bottom-4 md:mx-0 md:flex md:items-center md:justify-between md:gap-4 md:rounded-xl md:border md:shadow-[0_8px_24px_rgba(16,36,28,0.07)]">
          <div className="mb-2 min-w-0 md:mb-0">
            {loading ? (
              <Skeleton className="h-5 w-40" />
            ) : (
              <p aria-live="polite" className="flex flex-wrap items-center gap-x-3 text-sm tabular-nums">
                {showMissing && missing.length > 0 ? (
                  <span className="font-semibold text-destructive">{missing.length} siswa belum ditandai</span>
                ) : isStored ? (
                  <span className="flex items-center gap-1 font-semibold text-emerald-800">
                    <Check className="h-4 w-4" aria-hidden /> Tersimpan
                  </span>
                ) : missing.length > 0 ? (
                  <span className="font-semibold">{total - missing.length} dari {total} siswa</span>
                ) : (
                  <span className="font-semibold text-amber-800">Belum disimpan</span>
                )}
                {summary.map((o) => (
                  <span key={o.value} className={o.text}>{o.count} {o.label.toLowerCase()}</span>
                ))}
              </p>
            )}
          </div>
          <div className="flex gap-2">
            {!loading && missing.length > 0 && (
              <Button variant="outline" onClick={handleMarkRemaining} disabled={isSaving} className="flex-1 whitespace-nowrap px-3 md:flex-none">
                {missing.length === total ? "Tandai semua hadir" : "Tandai sisanya hadir"}
              </Button>
            )}
            <Button onClick={handleSave} disabled={loading || isSaving || isStored} className="flex-1 md:flex-none">
              {isSaving && <Loader2 className="animate-spin" />}
              Simpan absensi
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
