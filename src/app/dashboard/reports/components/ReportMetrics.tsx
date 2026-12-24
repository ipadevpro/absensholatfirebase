import { Skeleton } from "@/components/ui/skeleton";
import { AttendanceStats } from "@/types";

interface ReportMetricsProps {
  stats: AttendanceStats[];
  loading?: boolean;
}

export function ReportMetrics({ stats, loading = false }: ReportMetricsProps) {
  if (!loading && stats.length === 0) return null;

  const average = Math.round(stats.reduce((sum, s) => sum + s.percentage, 0) / (stats.length || 1));
  const bands = [
    { label: "Grade A", range: "90 ke atas", bar: "bg-emerald-800", count: stats.filter((s) => s.percentage >= 90).length },
    { label: "Grade B–C", range: "70 sampai 89", bar: "bg-emerald-400", count: stats.filter((s) => s.percentage >= 70 && s.percentage < 90).length },
    { label: "Grade D–E", range: "di bawah 70", bar: "bg-amber-600", count: stats.filter((s) => s.percentage < 70).length },
  ];

  return (
    <section aria-label="Ringkasan nilai" className="grid gap-5 rounded-xl border border-border bg-card p-5 sm:grid-cols-[auto_1fr] sm:items-center sm:gap-10">
      <div>
        <p className="text-base text-muted-foreground md:text-sm">Rata-rata nilai</p>
        {loading ? (
          <Skeleton className="mt-2 h-9 w-20" />
        ) : (
          <p className="mt-1 text-4xl font-semibold leading-tight tabular-nums">{average}</p>
        )}
      </div>
      <div>
        <div className="flex h-3 gap-0.5 overflow-hidden rounded-sm bg-foreground/10" aria-hidden>
          {!loading &&
            bands.filter((b) => b.count > 0).map((b) => <div key={b.label} className={b.bar} style={{ flexGrow: b.count }} />)}
        </div>
        <dl className="mt-3 grid grid-cols-3 gap-3">
          {bands.map((b) => (
            <div key={b.label}>
              <dt className="flex items-center gap-1.5 text-sm">
                <span className={`h-2.5 w-2.5 shrink-0 rounded-sm ${b.bar}`} aria-hidden />
                {b.label}
              </dt>
              <dd>
                {loading ? (
                  <Skeleton className="mt-1 h-6 w-16" />
                ) : (
                  <span className="text-base font-semibold tabular-nums">{b.count} siswa</span>
                )}
                <span className="block text-xs text-muted-foreground">{b.range}</span>
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
