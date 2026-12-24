import { EmptyState } from "@/components/shared/EmptyState";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getGrade } from "@/lib/db/reports";
import { cn } from "@/lib/utils";
import { AttendanceStats as AttendanceStatsType } from "@/types";

interface AttendanceStatsProps {
  stats: AttendanceStatsType[];
  loading?: boolean;
}

export function AttendanceStats({ stats, loading = false }: AttendanceStatsProps) {
  // Jumlah hari sama untuk seluruh kelas: tiap hari terhitung dua sholat
  const totalDays = stats.length > 0 ? stats[0].totalPrayers / 2 : 0;

  return (
    <section aria-labelledby="hasil-rekap" className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="hasil-rekap" className="text-lg font-semibold">Nilai per siswa</h2>
        {!loading && totalDays > 0 && (
          <p className="text-base tabular-nums text-muted-foreground md:text-sm">{totalDays} hari terabsen</p>
        )}
      </div>
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        {!loading && stats.length === 0 ? (
          <EmptyState title="Belum ada absensi di bulan ini" description="Pilih bulan, kelas, atau kategori lain untuk melihat nilainya." />
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="w-12 pr-0 sm:w-24">
                  <span className="sr-only sm:not-sr-only">Peringkat</span>
                </TableHead>
                <TableHead>Nama siswa</TableHead>
                <TableHead className="hidden text-right sm:table-cell">Hadir</TableHead>
                <TableHead className="hidden text-right sm:table-cell">Target</TableHead>
                <TableHead className="px-2 text-right sm:px-4">Nilai</TableHead>
                <TableHead className="w-16 pl-2 text-center sm:w-20">Grade</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading
                ? Array.from({ length: 8 }, (_, i) => (
                    <TableRow key={i} className="hover:bg-transparent">
                      <TableCell className="pr-0"><Skeleton className="h-5 w-5" /></TableCell>
                      <TableCell><Skeleton className="h-11 w-36 sm:h-5" /></TableCell>
                      <TableCell className="hidden sm:table-cell"><Skeleton className="ml-auto h-5 w-8" /></TableCell>
                      <TableCell className="hidden sm:table-cell"><Skeleton className="ml-auto h-5 w-8" /></TableCell>
                      <TableCell className="px-2 sm:px-4"><Skeleton className="ml-auto h-5 w-8" /></TableCell>
                      <TableCell className="pl-2"><Skeleton className="mx-auto h-5 w-5" /></TableCell>
                    </TableRow>
                  ))
                : stats.map((stat, index) => {
                    const grade = getGrade(stat.percentage);
                    const isLow = stat.percentage < 70;
                    return (
                      <TableRow key={stat.studentId} className="hover:bg-transparent">
                        <TableCell className="pr-0 tabular-nums text-muted-foreground">{index + 1}</TableCell>
                        <TableCell className="font-medium">
                          {stat.studentName}
                          <span className="block text-sm font-normal tabular-nums text-muted-foreground sm:hidden">
                            {stat.attended} dari {stat.totalPrayers} sholat
                          </span>
                        </TableCell>
                        <TableCell className="hidden text-right tabular-nums sm:table-cell">{stat.attended}</TableCell>
                        <TableCell className="hidden text-right tabular-nums text-muted-foreground sm:table-cell">{stat.totalPrayers}</TableCell>
                        <TableCell className={cn("px-2 text-right font-semibold tabular-nums sm:px-4", isLow && "text-amber-800")}>
                          {stat.percentage}
                        </TableCell>
                        <TableCell className={cn("pl-2 text-center font-semibold", isLow && "text-amber-800")}>{grade}</TableCell>
                      </TableRow>
                    );
                  })}
            </TableBody>
          </Table>
        )}
      </div>
    </section>
  );
}
