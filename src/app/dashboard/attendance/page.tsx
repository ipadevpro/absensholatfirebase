"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { format, isValid, isWeekend, parseISO, subDays } from "date-fns";
import { id as idLocale } from "date-fns/locale";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Field } from "@/components/shared/Field";
import { Notice } from "@/components/shared/Notice";
import { PageHeader } from "@/components/shared/PageHeader";
import { useAuth } from "@/contexts/AuthContext";
import { AVAILABLE_CLASSES } from "@/lib/constants";
import {
  AttendanceSchedule,
  MISSING_WINDOW_DAYS,
  findMissingSchedules,
  getAttendanceInRange,
} from "@/lib/db/attendance";
import { getAttendanceStartDate, getHolidays, isHoliday } from "@/lib/db/settings";
import { attendanceHref, classLabel, genderLabel, prayerLabel } from "@/lib/labels";
import { cn, getPrayersForDay } from "@/lib/utils";
import { Gender, Holiday, PrayerType } from "@/types";
import { AttendanceRecorder } from "./components/AttendanceRecorder";

function AttendanceContent() {
  const { role, profile, loading: authLoading } = useAuth();
  const params = useSearchParams();
  const [holidays, setHolidays] = useState<Holiday[] | null>(null);
  const [missed, setMissed] = useState<AttendanceSchedule[]>([]);

  const isCoordinator = role === "coordinator";
  const today = format(new Date(), "yyyy-MM-dd");

  // URL adalah sumber pilihan jadwal: tautan dari Beranda, tombol kembali, dan muat ulang tetap tepat
  const dateParam = params.get("date");
  const date = dateParam && isValid(parseISO(dateParam)) ? dateParam : today;
  const classes =
    role === "supervisor"
      ? AVAILABLE_CLASSES.filter((c) => (profile?.classes || []).includes(c.id))
      : AVAILABLE_CLASSES;
  const classParam = params.get("kelas");
  const classId: string | undefined = isCoordinator
    ? profile?.classId
    : (classes.find((c) => c.id === classParam) ?? classes[0])?.id;
  const gender: Gender = isCoordinator
    ? profile?.gender ?? "ikhwan"
    : params.get("kategori") === "akhwat"
      ? "akhwat"
      : "ikhwan";
  const prayers = getPrayersForDay(gender, parseISO(date));
  const prayer = prayers.find((p) => p === params.get("prayer")) ?? prayers[0];

  const select = (change: Partial<{ date: string; prayer: PrayerType; classId: string; gender: string }>) => {
    const next = { date, prayer, ...(isCoordinator ? {} : { classId, gender }), ...change };
    window.history.replaceState(null, "", attendanceHref(next));
  };

  useEffect(() => {
    getHolidays().then(setHolidays);
  }, []);

  const coordinatorClass: string | undefined = isCoordinator ? profile?.classId : undefined;
  const coordinatorGender: Gender | undefined = isCoordinator ? profile?.gender : undefined;
  useEffect(() => {
    if (!coordinatorClass || !coordinatorGender || !holidays) return;
    let cancelled = false;
    const now = new Date();
    const from = format(subDays(now, MISSING_WINDOW_DAYS - 1), "yyyy-MM-dd");
    Promise.all([
      getAttendanceInRange(coordinatorClass, coordinatorGender, from, format(now, "yyyy-MM-dd")),
      getAttendanceStartDate(),
    ])
      .then(([records, startDate]) => {
        if (!cancelled) {
          setMissed(findMissingSchedules({ records, gender: coordinatorGender, today: now, startDate, holidays }));
        }
      })
      .catch((e) => console.error("Error checking missing records:", e));
    return () => {
      cancelled = true;
    };
  }, [coordinatorClass, coordinatorGender, holidays]);

  if (!role) {
    if (authLoading) return <AttendancePageSkeleton />;
    return (
      <Notice title="Akun ini belum punya peran">
        Minta admin sekolah mendaftarkan akun sebagai koordinator atau pembina, lalu masuk lagi.
      </Notice>
    );
  }

  const holiday = isHoliday(date, holidays ?? []);
  const otherMissed = missed.filter((m) => m.date !== today && !(m.date === date && m.prayer === prayer));

  return (
    <>
      <PageHeader
        title="Absensi"
        description={
          (classId ? `Kelas ${classLabel(classId)} ${genderLabel(gender)} · ` : "") +
          format(parseISO(date), "EEEE, d MMMM yyyy", { locale: idLocale })
        }
      />

      {otherMissed.length > 0 && (
        <Notice tone="warning" title={`${otherMissed.length} jadwal terlewat dalam 5 hari terakhir`}>
          <ul className="mt-2 flex flex-wrap gap-2">
            {otherMissed.map((m) => (
              <li key={m.date + m.prayer}>
                <Button asChild variant="outline" size="sm">
                  <Link href={attendanceHref(m)} scroll={false}>
                    Isi {prayerLabel(m.prayer)}, {format(parseISO(m.date), "EEE d MMM", { locale: idLocale })}
                  </Link>
                </Button>
              </li>
            ))}
          </ul>
        </Notice>
      )}

      <div className={cn("grid gap-3", isCoordinator ? "sm:max-w-xs" : "grid-cols-2 sm:grid-cols-3")}>
        <Field id="date" label="Tanggal" className={isCoordinator ? undefined : "col-span-2 sm:col-span-1"}>
          <Input
            id="date"
            type="date"
            value={date}
            onChange={(e) => e.target.value && select({ date: e.target.value })}
          />
        </Field>
        {!isCoordinator && (
          <>
            <Field id="class" label="Kelas">
              <Select value={classId} onValueChange={(v) => select({ classId: v })}>
                <SelectTrigger id="class">
                  <SelectValue placeholder="Pilih kelas" />
                </SelectTrigger>
                <SelectContent>
                  {classes.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field id="gender" label="Kategori">
              <Select value={gender} onValueChange={(v) => select({ gender: v })}>
                <SelectTrigger id="gender">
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
      </div>

      {holiday ? (
        <Notice tone="warning" title={`Hari libur sekolah${holiday.description ? `: ${holiday.description}` : ""}`}>
          {isCoordinator
            ? "Absensi dikunci pada tanggal ini. Pilih tanggal lain untuk mengisi."
            : "Koordinator tidak bisa mengisi absensi pada tanggal ini."}
        </Notice>
      ) : isWeekend(parseISO(date)) ? (
        <Notice title="Tanggal ini akhir pekan">Biasanya tidak ada jadwal sholat di sekolah.</Notice>
      ) : null}

      {classId ? (
        <AttendanceRecorder
          classId={classId}
          gender={gender}
          date={date}
          prayer={prayer}
          prayers={prayers}
          onPrayerChange={(p) => select({ prayer: p })}
          onSaved={() => setMissed((list) => list.filter((m) => !(m.date === date && m.prayer === prayer)))}
          locked={Boolean(holiday && isCoordinator)}
          loadingHolidays={holidays === null}
          userRole={role}
        />
      ) : (
        <Notice title="Belum ada kelas binaan">Minta admin sekolah menambahkan kelas binaan ke akun ini.</Notice>
      )}
    </>
  );
}

function AttendancePageSkeleton() {
  return (
    <>
      <PageHeader title="Absensi" description={<Skeleton className="h-6 w-56 md:h-5" />} />
      <Skeleton className="h-11 w-full sm:max-w-xs md:h-10" />
      <Skeleton className="h-[52px] w-full rounded-xl sm:max-w-xs md:h-11" />
      <div className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card" aria-hidden>
        {Array.from({ length: 6 }, (_, row) => (
          <div key={row} className="space-y-2 p-4 py-3 md:flex md:items-center md:justify-between md:space-y-0 md:py-2">
            <Skeleton className="h-6 w-40 md:h-5" />
            <div className="grid grid-cols-4 gap-1.5 md:w-80">
              {Array.from({ length: 4 }, (_, cell) => (
                <Skeleton key={cell} className="h-11 rounded-lg md:h-10" />
              ))}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

export default function AttendancePage() {
  return (
    <Suspense fallback={<AttendancePageSkeleton />}>
      <AttendanceContent />
    </Suspense>
  );
}
