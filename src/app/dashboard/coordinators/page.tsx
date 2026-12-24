"use client";

import { useCallback, useEffect, useState } from "react";
import { AdminOnly } from "@/components/shared/AdminOnly";
import { LoadError } from "@/components/shared/LoadError";
import { useAuth } from "@/contexts/AuthContext";
import { getAllCoordinators } from "@/lib/db/coordinators";
import { Coordinator } from "@/types";
import CoordinatorsList from "./components/CoordinatorsList";

export default function CoordinatorsPage() {
  const { role } = useAuth();
  const [coordinators, setCoordinators] = useState<Coordinator[] | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      setCoordinators(await getAllCoordinators());
    } catch (e) {
      console.error("Error loading coordinators:", e);
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    if (role === "admin") load();
  }, [role, load]);

  return (
    <AdminOnly>
      {failed ? <LoadError onRetry={load} /> : <CoordinatorsList initialCoordinators={coordinators ?? []} loading={!coordinators} />}
    </AdminOnly>
  );
}
