"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { endOfMonth, format, isWeekend, parseISO, startOfMonth, subDays } from "date-fns";
import { id as idLocale } from "date-fns/locale";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/shared/PageHeader";
import {
  AttendanceSchedule,
  MISSING_WINDOW_DAYS,
  findMissingSchedules,
  getAttendanceInRange,
} from "@/lib/db/attendance";
import { getAttendanceStartDate, getHolidays, isHoliday } from "@/lib/db/settings";
import { getStudentsByClass } from "@/lib/db/students";
import { attendanceHref, classLabel, genderLabel, prayerLabel } from "@/lib/labels";
import { getPrayersForDay } from "@/lib/utils";
import { Coordinator, Holiday, PrayerType } from "@/types";
import { LoadError } from "@/components/shared/LoadError";
import { Verse } from "./Verse";

interface CoordinatorData {
  todaySchedules: { prayer: PrayerType; filled: boolean }[];
  holiday?: Holiday;
  missed: AttendanceSchedule[];
  students: number;
  monthRate: number | null;
}

const iso = (d: Date) => format(d, "yyyy-MM-dd");

export function CoordinatorOverview({ profile }: { profile: Coordinator }) {
  const [data, setData] = useState<CoordinatorData | null>(null);
  const [failed, setFailed] = useState(false);
  const { classId, gender } = profile;

  const load = useCallback(async () => {
    setFailed(false);
    try {
      const now = new Date();
      const today = iso(now);
      const monthStart = iso(startOfMonth(now));
      const windowStart = iso(subDays(now, MISSING_WINDOW_DAYS - 1));
      const [classStudents, records, startDate, holidays] = await Promise.all([
        getStudentsByClass(classId),
        getAttendanceInRange(classId, gender, monthStart < windowStart ? monthStart : windowStart, iso(endOfMonth(now))),
        getAttendanceStartDate(),
        getHolidays(),
      ]);

      const students = classStudents.filter((s) => s.gender === gender);
      const monthRecords = records.filter((r) => r.date >= monthStart);
      const possible = monthRecords.length * students.length;
      const attended = monthRecords.reduce(
        (sum, r) => sum + students.filter((s) => ["hadir", "haid"].includes(r.statuses?.[s.id] ?? "")).length,
        0
      );
      const holiday = isHoliday(today, holidays);
      const filledToday = new Set(records.filter((r) => r.date === today).map((r) => r.prayerType));

      setData({
        holiday,
        todaySchedules:
          holiday || isWeekend(now)
            ? []
            : getPrayersForDay(gender, now).map((prayer) => ({ prayer, filled: filledToday.has(prayer) })),
        missed: findMissingSchedules({ records, gender, today: now, startDate, holidays }).filter((m) => m.date !== today),
        students: students.length,
        monthRate: possible > 0 ? Math.round((attended / possible) * 100) : null,
      });
    } catch (e) {
      console.error("Error loading coordinator overview:", e);
      setFailed(true);
    }
  }, [classId, gender]);

  useEffect(() => {
    load();
  }, [load]);

  const today = iso(new Date());
  const nextPrayer = data?.todaySchedules.find((s) => !s.filled)?.prayer;

  return (
    <>
      <PageHeader
        title={`Assalamu'alaikum, ${profile.name || "Koordinator"}`}
        description={`${format(new Date(), "EEEE, d MMMM yyyy", { locale: idLocale })} · Kelas ${classLabel(classId)} ${genderLabel(gender)}`}
      />

      {failed ? (
        <LoadError onRetry={load} />
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <section aria-labelledby="hari-ini" className="space-y-3">
              <h2 id="hari-ini" className="text-lg font-semibold">Hari ini</h2>
              <div className="rounded-xl border border-border bg-card">
                {!data ? (
                  <div className="space-y-5 p-5">
                    <Skeleton className="h-11 w-full" />
                    <Skeleton className="h-11 w-full" />
                  </div>
                ) : data.todaySchedules.length === 0 ? (
                  <p className="p-5 text-base text-muted-foreground">
                    {data.holiday
                      ? `Libur sekolah${data.holiday.description ? `: ${data.holiday.description}` : ""}. Tidak ada absensi yang perlu diisi.`
                      : "Akhir pekan. Tidak ada absensi yang perlu diisi."}
                  </p>
                ) : (
                  <ul className="divide-y divide-border">
                    {data.todaySchedules.map(({ prayer, filled }) => (
                      <li key={prayer} className="flex items-center justify-between gap-4 p-5">
                        <div>
                          <p className="text-xl font-semibold leading-tight">{prayerLabel(prayer)}</p>
                          <p className="mt-0.5 flex items-center gap-1.5 text-base text-muted-foreground md:text-sm">
                            {filled && <Check className="h-4 w-4 text-emerald-700" aria-hidden />}
                            {filled ? "Sudah diisi" : "Belum diisi"}
                          </p>
                        </div>
                        <Button asChild size="lg" variant={prayer === nextPrayer ? "default" : "outline"}>
                          <Link href={attendanceHref({ date: today, prayer })}>
                            {filled ? "Lihat" : `Isi ${prayerLabel(prayer)}`}
                          </Link>
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>

            {data && data.missed.length > 0 && (
              <section aria-labelledby="terlewat" className="space-y-3">
                <h2 id="terlewat" className="text-lg font-semibold">
                  Terlewat <span className="tabular-nums text-amber-800">({data.missed.length})</span>
                </h2>
                <ul className="divide-y divide-amber-300 rounded-xl border border-amber-300 bg-amber-50">
                  {data.missed.map((m) => (
                    <li key={m.date + m.prayer} className="flex items-center justify-between gap-4 py-2 pl-5 pr-3">
                      <p className="text-base text-amber-950 md:text-sm">
                        <span className="font-semibold">{prayerLabel(m.prayer)}</span>,{" "}
                        {format(parseISO(m.date), "EEEE d MMMM", { locale: idLocale })}
                      </p>
                      <Button asChild variant="outline" size="sm">
                        <Link href={attendanceHref(m)} aria-label={`Isi ${prayerLabel(m.prayer)} ${m.date}`}>Isi</Link>
                      </Button>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>

          <section aria-labelledby="bulan-ini" className="space-y-3">
            <h2 id="bulan-ini" className="text-lg font-semibold">
              Bulan {format(new Date(), "MMMM", { locale: idLocale })}
            </h2>
            <div className="rounded-xl border border-border bg-card p-5">
              {!data ? (
                <Skeleton className="h-20 w-full" />
              ) : data.monthRate === null ? (
                <p className="text-base text-muted-foreground md:text-sm">
                  Persentase kehadiran muncul setelah absensi pertama bulan ini disimpan.
                </p>
              ) : (
                <>
                  <p className="text-4xl font-semibold leading-none tabular-nums">{data.monthRate}%</p>
                  <p className="mt-2 text-base text-muted-foreground md:text-sm">
                    rata-rata kehadiran {data.students} siswa
                  </p>
                  <Button asChild variant="outline" className="mt-4 w-full">
                    <Link href="/dashboard/reports">Lihat laporan</Link>
                  </Button>
                </>
              )}
            </div>
          </section>
        </div>
      )}
      <Verse />
    </>
  );
}
