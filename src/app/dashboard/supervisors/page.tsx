"use client";

import { useCallback, useEffect, useState } from "react";
import { syncSupervisorEmails } from "@/app/actions/supervisor";
import { AdminOnly } from "@/components/shared/AdminOnly";
import { LoadError } from "@/components/shared/LoadError";
import { useAuth } from "@/contexts/AuthContext";
import { getAllSupervisors } from "@/lib/db/supervisors";
import { Supervisor } from "@/types";
import SupervisorsList from "./components/SupervisorsList";

export default function SupervisorsPage() {
  const { role } = useAuth();
  const [supervisors, setSupervisors] = useState<Supervisor[] | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      const data = await getAllSupervisors();
      setSupervisors(data);
      if (data.some((s) => !s.email)) {
        syncSupervisorEmails().then((res) => {
          if (res.success && res.count && res.count > 0) {
            getAllSupervisors().then(setSupervisors);
          }
        });
      }
    } catch (e) {
      console.error("Error loading supervisors:", e);
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    if (role === "admin") load();
  }, [role, load]);

  return (
    <AdminOnly>
      {failed ? <LoadError onRetry={load} /> : <SupervisorsList initialSupervisors={supervisors ?? []} loading={!supervisors} />}
    </AdminOnly>
  );
}
