"use client";

import { useEffect, useState } from "react";
import { AdminOnly } from "@/components/shared/AdminOnly";
import { PageHeader } from "@/components/shared/PageHeader";
import { getAttendanceStartDate, getHolidays } from "@/lib/db/settings";
import { useAuth } from "@/contexts/AuthContext";
import { Holiday } from "@/types";
import { HolidaySettings } from "./components/HolidaySettings";
import { StartDateSettings } from "./components/StartDateSettings";

export default function SettingsPage() {
  const { role } = useAuth();
  const [loaded, setLoaded] = useState<{ startDate: string; holidays: Holiday[] } | null>(null);

  useEffect(() => {
    if (role !== "admin") return;
    Promise.all([getAttendanceStartDate(), getHolidays()]).then(([startDate, holidays]) =>
      setLoaded({ startDate: startDate || "", holidays })
    );
  }, [role]);

  return (
    <AdminOnly>
      <PageHeader title="Pengaturan" description="Berlaku untuk semua kelas." />
      <StartDateSettings initialDate={loaded?.startDate} />
      <HolidaySettings initialHolidays={loaded?.holidays} />
    </AdminOnly>
  );
}
