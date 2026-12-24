"use client";

import Link from "next/link";
import { Check } from "lucide-react";
import { isWeekend, parseISO } from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";
import { scheduleKey } from "@/lib/db/attendance";
import { attendanceHref, genderLabel, prayerLabel } from "@/lib/labels";
import { cn, getPrayersForDay } from "@/lib/utils";
import { Gender, Holiday } from "@/types";

const GENDERS: Gender[] = ["ikhwan", "akhwat"];

interface TodayBoardProps {
  classes: { id: string; name: string }[];
  date: string;
  filled: Set<string>;
  holiday?: Holiday;
  loading: boolean;
}

/** Papan pengisian hari ini: satu baris per kelas, satu kotak per jadwal sholat. */
export function TodayBoard({ classes, date, filled, holiday, loading }: TodayBoardProps) {
  const day = parseISO(date);

  if (holiday || isWeekend(day)) {
    return (
      <section className="rounded-xl border border-border bg-card p-5">
        <h2 className="text-base font-semibold">Tidak ada jadwal hari ini</h2>
        <p className="mt-1 text-base text-muted-foreground md:text-sm">
          {holiday ? `Libur sekolah${holiday.description ? `: ${holiday.description}` : ""}.` : "Hari ini akhir pekan."}
        </p>
      </section>
    );
  }

  const columns = GENDERS.flatMap((gender) =>
    getPrayersForDay(gender, day).map((prayer) => ({ gender, prayer }))
  );
  const total = classes.length * columns.length;
  const done = classes.reduce(
    (sum, cls) => sum + columns.filter((c) => filled.has(scheduleKey(date, cls.id, c.gender, c.prayer))).length,
    0
  );
  const grades = Array.from(new Set(classes.map((c) => c.id.charAt(0))));

  return (
    <section aria-labelledby="papan-hari-ini" className="space-y-4">
      <div className="space-y-2">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2 id="papan-hari-ini" className="text-lg font-semibold">Pengisian hari ini</h2>
          {loading ? (
            <Skeleton className="h-5 w-36" />
          ) : (
            <p className="text-base tabular-nums text-muted-foreground md:text-sm">
              <span className="font-semibold text-foreground">{done}</span> dari {total} jadwal terisi
            </p>
          )}
        </div>
        <div className="h-2 overflow-hidden rounded-sm bg-foreground/10">
          <div
            className="h-full w-full origin-left bg-primary transition-transform duration-300"
            style={{ transform: `scaleX(${loading || total === 0 ? 0 : done / total})` }}
          />
        </div>
      </div>

      <div className={cn("grid items-start gap-4", grades.length === 2 && "md:grid-cols-2", grades.length > 2 && "md:grid-cols-2 lg:grid-cols-3")}>
        {grades.map((grade) => (
          <div key={grade} className="overflow-hidden rounded-xl border border-border bg-card">
            <table className="w-full table-fixed border-collapse">
              <caption className="sr-only">Status pengisian absensi kelas {grade}</caption>
              <thead className="text-xs font-medium text-muted-foreground">
                <tr>
                  <th rowSpan={2} scope="col" className="w-14 border-b border-border pl-4 text-left align-bottom font-medium">
                    <span className="block pb-2">Kelas</span>
                  </th>
                  {GENDERS.map((gender) => (
                    <th key={gender} colSpan={2} scope="colgroup" className="pt-3 font-semibold text-foreground">
                      {genderLabel(gender)}
                    </th>
                  ))}
                </tr>
                <tr className="border-b border-border">
                  {columns.map((c) => (
                    <th key={c.gender + c.prayer} scope="col" className="pb-2 pt-0.5 font-medium">
                      {prayerLabel(c.prayer)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {classes
                  .filter((cls) => cls.id.startsWith(grade))
                  .map((cls) => (
                    <tr key={cls.id}>
                      <th scope="row" className="pl-4 text-left text-base font-semibold tabular-nums md:text-sm">
                        {cls.name}
                      </th>
                      {columns.map((c) => {
                        const isFilled = filled.has(scheduleKey(date, cls.id, c.gender, c.prayer));
                        const description = `${cls.name} ${genderLabel(c.gender)} ${prayerLabel(c.prayer)}`;
                        return (
                          <td key={c.gender + c.prayer} className="p-0.5">
                            {loading ? (
                              <Skeleton className="h-11 md:h-9" />
                            ) : (
                              <Link
                                href={attendanceHref({ date, prayer: c.prayer, classId: cls.id, gender: c.gender })}
                                aria-label={isFilled ? `Lihat ${description}, sudah terisi` : `Isi ${description}, belum terisi`}
                                className={cn(
                                  "flex h-11 items-center justify-center rounded-md text-sm font-semibold transition-colors duration-150 md:h-9",
                                  isFilled
                                    ? "bg-emerald-100 text-emerald-900 hover:bg-emerald-200"
                                    : "border border-dashed border-input text-muted-foreground hover:border-solid hover:border-primary hover:text-primary"
                                )}
                              >
                                {isFilled ? <Check className="h-4 w-4" aria-hidden /> : "Isi"}
                              </Link>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        ))}
      </div>
    </section>
  );
}
