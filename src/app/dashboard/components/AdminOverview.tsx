"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { collection, getDocs, limit, orderBy, query } from "firebase/firestore";
import { format } from "date-fns";
import { id as idLocale } from "date-fns/locale";
import { ChevronRight } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { Skeleton } from "@/components/ui/skeleton";
import { db } from "@/lib/firebase/config";
import { AVAILABLE_CLASSES } from "@/lib/constants";
import { getFilledSchedules } from "@/lib/db/attendance";
import { getHolidays, isHoliday } from "@/lib/db/settings";
import { classLabel, genderLabel, prayerLabel } from "@/lib/labels";
import { Holiday } from "@/types";
import { LoadError } from "@/components/shared/LoadError";
import { TodayBoard } from "./TodayBoard";
import { Verse } from "./Verse";

interface Activity {
  id: string;
  date: string;
  classId: string;
  gender: string;
  prayerType: string;
  updatedAt?: any;
}

interface AdminData {
  filled: Set<string>;
  holidays: Holiday[];
  students: number;
  coordinators: number;
  supervisors: number;
  activities: Activity[];
}

function toDate(value: any): Date | null {
  if (!value) return null;
  return value.toDate ? value.toDate() : new Date(value);
}

export function AdminOverview() {
  const [data, setData] = useState<AdminData | null>(null);
  const [failed, setFailed] = useState(false);
  const today = format(new Date(), "yyyy-MM-dd");

  const load = useCallback(async () => {
    setFailed(false);
    try {
      const [filled, holidays, students, coordinators, supervisors, activities] = await Promise.all([
        getFilledSchedules(today),
        getHolidays(),
        getDocs(collection(db, "students")),
        getDocs(collection(db, "coordinators")),
        getDocs(collection(db, "supervisors")),
        getDocs(query(collection(db, "attendance"), orderBy("updatedAt", "desc"), limit(5))),
      ]);
      setData({
        filled,
        holidays,
        students: students.size,
        coordinators: coordinators.size,
        supervisors: supervisors.size,
        activities: activities.docs.map((d) => ({ id: d.id, ...d.data() }) as Activity),
      });
    } catch (e) {
      console.error("Error loading admin overview:", e);
      setFailed(true);
    }
  }, [today]);

  useEffect(() => {
    load();
  }, [load]);

  const totals = [
    { href: "/dashboard/students", label: "Siswa", value: data?.students },
    { href: "/dashboard/coordinators", label: "Koordinator", value: data?.coordinators },
    { href: "/dashboard/supervisors", label: "Pembina", value: data?.supervisors },
  ];

  return (
    <>
      <PageHeader
        title="Assalamu'alaikum"
        description={format(new Date(), "EEEE, d MMMM yyyy", { locale: idLocale })}
      />
      {failed && <LoadError onRetry={load} />}

      {!failed && (
        <>
          <TodayBoard
            classes={AVAILABLE_CLASSES}
            date={today}
            filled={data?.filled ?? new Set()}
            holiday={isHoliday(today, data?.holidays ?? [])}
            loading={!data}
          />

          <div className="grid items-start gap-6 lg:grid-cols-3">
            <section aria-labelledby="aktivitas" className="space-y-3 lg:col-span-2">
              <h2 id="aktivitas" className="text-lg font-semibold">Terakhir diisi</h2>
              <div className="rounded-xl border border-border bg-card">
                {data && data.activities.length === 0 ? (
                  <EmptyState title="Belum ada absensi" description="Absensi yang disimpan koordinator akan muncul di sini." />
                ) : (
                  <ul className="divide-y divide-border">
                    {data
                      ? data.activities.map((act) => {
                          const updated = toDate(act.updatedAt);
                          return (
                            <li key={act.id} className="flex items-baseline justify-between gap-4 px-4 py-3">
                              <p className="min-w-0 text-base md:text-sm">
                                <span className="font-semibold">{classLabel(act.classId)} {genderLabel(act.gender)}</span>
                                <span className="text-muted-foreground"> · {prayerLabel(act.prayerType)}</span>
                              </p>
                              {updated && (
                                <time dateTime={updated.toISOString()} className="shrink-0 text-sm tabular-nums text-muted-foreground">
                                  {format(updated, "d MMM, HH.mm", { locale: idLocale })}
                                </time>
                              )}
                            </li>
                          );
                        })
                      : Array.from({ length: 5 }, (_, i) => (
                          <li key={i} className="px-4 py-3"><Skeleton className="h-6 w-48 md:h-5" /></li>
                        ))}
                  </ul>
                )}
              </div>
            </section>

            <section aria-labelledby="data-sekolah" className="space-y-3">
              <h2 id="data-sekolah" className="text-lg font-semibold">Data sekolah</h2>
              <ul className="divide-y divide-border rounded-xl border border-border bg-card">
                {totals.map((t) => (
                  <li key={t.href}>
                    <Link href={t.href} className="flex min-h-[3rem] items-center gap-3 px-4 text-base transition-colors duration-150 hover:bg-accent md:text-sm">
                      <span className="flex-1">{t.label}</span>
                      {t.value === undefined ? (
                        <Skeleton className="h-5 w-8" />
                      ) : (
                        <span className="font-semibold tabular-nums">{t.value.toLocaleString("id-ID")}</span>
                      )}
                      <ChevronRight className="h-4 w-4 text-muted-foreground" aria-hidden />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </>
      )}
      <Verse />
    </>
  );
}
