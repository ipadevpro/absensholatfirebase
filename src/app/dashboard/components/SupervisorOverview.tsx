"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { collection, getDocs, query, where } from "firebase/firestore";
import { format } from "date-fns";
import { id as idLocale } from "date-fns/locale";
import { Notice } from "@/components/shared/Notice";
import { PageHeader } from "@/components/shared/PageHeader";
import { db } from "@/lib/firebase/config";
import { AVAILABLE_CLASSES } from "@/lib/constants";
import { getFilledSchedules } from "@/lib/db/attendance";
import { getHolidays, isHoliday } from "@/lib/db/settings";
import { Holiday, Supervisor } from "@/types";
import { LoadError } from "@/components/shared/LoadError";
import { TodayBoard } from "./TodayBoard";
import { Verse } from "./Verse";

interface SupervisorData {
  filled: Set<string>;
  holidays: Holiday[];
  students: number;
}

export function SupervisorOverview({ profile }: { profile: Supervisor }) {
  const [data, setData] = useState<SupervisorData | null>(null);
  const [failed, setFailed] = useState(false);
  const today = format(new Date(), "yyyy-MM-dd");

  const classes = useMemo(
    () => AVAILABLE_CLASSES.filter((c) => (profile.classes || []).includes(c.id)),
    [profile.classes]
  );

  const load = useCallback(async () => {
    if (classes.length === 0) return;
    setFailed(false);
    try {
      const [filled, holidays, students] = await Promise.all([
        getFilledSchedules(today),
        getHolidays(),
        getDocs(query(collection(db, "students"), where("classId", "in", classes.map((c) => c.id)))),
      ]);
      setData({ filled, holidays, students: students.size });
    } catch (e) {
      console.error("Error loading supervisor overview:", e);
      setFailed(true);
    }
  }, [classes, today]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <>
      <PageHeader
        title={`Assalamu'alaikum, ${profile.name || "Pembina"}`}
        description={
          format(new Date(), "EEEE, d MMMM yyyy", { locale: idLocale }) +
          (data ? ` · ${classes.length} kelas binaan, ${data.students} siswa` : "")
        }
      />
      {classes.length === 0 ? (
        <Notice title="Belum ada kelas binaan">Minta admin sekolah menambahkan kelas binaan ke akun ini.</Notice>
      ) : failed ? (
        <LoadError onRetry={load} />
      ) : (
        <TodayBoard
          classes={classes}
          date={today}
          filled={data?.filled ?? new Set()}
          holiday={isHoliday(today, data?.holidays ?? [])}
          loading={!data}
        />
      )}
      <Verse />
    </>
  );
}
