import * as XLSX from "xlsx";
import { Student, AttendanceStats } from "@/types";
import { AVAILABLE_CLASSES } from "@/lib/constants";

const CLASS_ORDER = new Map(AVAILABLE_CLASSES.map((c, i) => [c.id, i]));

function jumatValue(item: { gender: string; jumatScore?: number | null }) {
  if (item.gender !== "ikhwan") return "-";
  return item.jumatScore !== null && item.jumatScore !== undefined ? item.jumatScore : "-";
}

function compareByName(a: { studentName: string }, b: { studentName: string }) {
  return a.studentName.localeCompare(b.studentName, "id", { sensitivity: "base" });
}

function compareByClassThenName(
  a: { classId: string; studentName: string },
  b: { classId: string; studentName: string }
) {
  const ca = CLASS_ORDER.get(a.classId) ?? Number.MAX_SAFE_INTEGER;
  const cb = CLASS_ORDER.get(b.classId) ?? Number.MAX_SAFE_INTEGER;
  if (ca !== cb) return ca - cb;
  if (a.classId !== b.classId) return a.classId.localeCompare(b.classId);
  return compareByName(a, b);
}

/** Groups items (already sorted by class then name) by class, preserving order. */
function groupByClass<T extends { classId: string; className: string }>(items: T[]) {
  const groups: { classId: string; className: string; items: T[] }[] = [];
  for (const item of items) {
    const last = groups[groups.length - 1];
    if (last && last.classId === item.classId) last.items.push(item);
    else groups.push({ classId: item.classId, className: item.className, items: [item] });
  }
  return groups;
}

/** Excel sheet names: max 31 chars, no []:*?/\ and must be unique. */
function uniqueSheetName(name: string, used: Set<string>) {
  const base = name.replace(/[\[\]:*?/\\]/g, "-").slice(0, 31) || "Sheet";
  let candidate = base;
  let n = 2;
  while (used.has(candidate.toLowerCase())) {
    const suffix = ` (${n++})`;
    candidate = base.slice(0, 31 - suffix.length) + suffix;
  }
  used.add(candidate.toLowerCase());
  return candidate;
}

export interface DailyStudentAttendance {
  studentId: string;
  studentNis?: string;
  studentName: string;
  classId: string;
  className: string;
  gender: string;
  dailyStatus: Record<string, string>; // dateStr -> status summary
  totalAttended: number;
  totalTarget: number;
  score: number; // numeric without %
  grade: string;
  jumatAttended?: number;
  jumatTarget?: number;
  jumatScore?: number | null;
}

export interface MonthlyStudentSummary {
  studentId: string;
  studentNis?: string;
  studentName: string;
  classId: string;
  className: string;
  gender: string;
  monthlyScores: Record<number, number | null>; // 1-12 -> score or null
  jumatAttended?: number;
  jumatTarget?: number;
  jumatScore?: number | null;
  averageScore: number; // numeric without %
  grade: string;
}

export function exportMonthlyReportToXLSX({
  className,
  gender,
  monthName,
  year,
  dates,
  data,
}: {
  className: string;
  gender: string;
  monthName: string;
  year: number;
  dates: string[];
  data: DailyStudentAttendance[];
}) {
  const wb = XLSX.utils.book_new();

  // 1. Prepare Header Rows
  const titleRow = [`LAPORAN ABSENSI SHOLAT BERJAMAAH - KELAS ${className.toUpperCase()} (${gender.toUpperCase()})`];
  const subTitleRow = [`Periode: ${monthName} ${year} • Nilai tanpa simbol % • Haid dihitung hadir`];
  const blankRow: any[] = [];

  // 2. Table Column Headers
  const dateHeaders = dates.map(d => {
    const parts = d.split("-");
    return parts.length === 3 ? `Tgl ${parts[2]}` : d;
  });

  const tableHeaders = [
    "No",
    "NIS",
    "Nama Siswa",
    "Kelas",
    "Kategori",
    ...dateHeaders,
    "Total Hadir",
    "Total Target",
    "Nilai Sholat Jum'at",
    "Nilai",
    "Grade",
  ];

  // 3. Table Data Rows
  const dataRows = [...data].sort(compareByName).map((item, idx) => {
    const dateValues = dates.map(d => item.dailyStatus[d] || "-");
    const jumatCol = item.gender === "ikhwan"
      ? (item.jumatScore !== null && item.jumatScore !== undefined ? item.jumatScore : "-")
      : "-";

    return [
      idx + 1,
      item.studentNis || "-",
      item.studentName,
      item.className,
      item.gender === "ikhwan" ? "Ikhwan" : "Akhwat",
      ...dateValues,
      item.totalAttended,
      item.totalTarget,
      jumatCol,
      item.score, // pure numeric without %
      item.grade,
    ];
  });

  const allRows = [titleRow, subTitleRow, blankRow, tableHeaders, ...dataRows];
  const ws = XLSX.utils.aoa_to_sheet(allRows);

  const colWidths = [
    { wch: 5 },  // No
    { wch: 14 }, // NIS
    { wch: 28 }, // Nama
    { wch: 10 }, // Kelas
    { wch: 10 }, // Kategori
    ...dates.map(() => ({ wch: 10 })), // dates
    { wch: 12 }, // Total Hadir
    { wch: 12 }, // Total Target
    { wch: 20 }, // Nilai Sholat Jum'at
    { wch: 8 },  // Nilai
    { wch: 8 },  // Grade
  ];
  ws["!cols"] = colWidths;

  XLSX.utils.book_append_sheet(wb, ws, "Rekap Bulanan");
  const fileName = `Laporan_Absen_${className}_${gender}_${monthName}_${year}.xlsx`;
  XLSX.writeFile(wb, fileName);
}

export function exportRangeReportToXLSX({
  title,
  year,
  startMonth,
  endMonth,
  monthlySummaries,
  dailyAttendances,
  allDates,
}: {
  title: string;
  year: number;
  startMonth: number;
  endMonth: number;
  monthlySummaries: MonthlyStudentSummary[];
  dailyAttendances: DailyStudentAttendance[];
  allDates: string[];
}) {
  const wb = XLSX.utils.book_new();

  const monthNames = [
    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember"
  ];

  const selectedMonths: number[] = [];
  for (let m = startMonth; m <= endMonth; m++) {
    selectedMonths.push(m);
  }
  const selectedMonthHeaders = selectedMonths.map(m => monthNames[m - 1]);

  let periodLabel = `${monthNames[startMonth - 1]} - ${monthNames[endMonth - 1]}`;
  if (startMonth === endMonth) {
    periodLabel = monthNames[startMonth - 1];
  } else if (startMonth === 7 && endMonth === 12) {
    periodLabel = `Semester Ganjil (${monthNames[startMonth - 1]} - ${monthNames[endMonth - 1]})`;
  } else if (startMonth === 1 && endMonth === 6) {
    periodLabel = `Semester Genap (${monthNames[startMonth - 1]} - ${monthNames[endMonth - 1]})`;
  } else if (startMonth === 1 && endMonth === 12) {
    periodLabel = `1 Tahun Penuh`;
  }

  const subTitle = `Periode: ${periodLabel} ${year} • Nilai tanpa simbol % • Haid dihitung hadir`;
  const blank: any[] = [];
  const multiClass = new Set([
    ...monthlySummaries.map(s => s.classId),
    ...dailyAttendances.map(d => d.classId),
  ]).size > 1;

  const monthlyHeaders = [
    "No",
    "NIS",
    "Nama Siswa",
    "Kelas",
    "Kategori",
    ...selectedMonthHeaders,
    "Nilai Sholat Jum'at",
    "Rata-rata Nilai",
    "Grade",
  ];
  const monthlyCols = [
    { wch: 5 },  // No
    { wch: 14 }, // NIS
    { wch: 28 }, // Nama
    { wch: 10 }, // Kelas
    { wch: 10 }, // Kategori
    ...selectedMonths.map(() => ({ wch: 12 })), // Month columns
    { wch: 20 }, // Nilai Sholat Jum'at
    { wch: 15 }, // Rata-rata Nilai
    { wch: 8 },  // Grade
  ];
  const toMonthlyRows = (items: MonthlyStudentSummary[]) => items.map((item, idx) => {
    const monthCols = selectedMonths.map(m => {
      const val = item.monthlyScores[m];
      return val !== null && val !== undefined ? val : "-";
    });
    return [
      idx + 1,
      item.studentNis || "-",
      item.studentName,
      item.className,
      item.gender === "ikhwan" ? "Ikhwan" : "Akhwat",
      ...monthCols,
      jumatValue(item),
      item.averageScore,
      item.grade,
    ];
  });

  const dailyHeaders = [
    "No",
    "NIS",
    "Nama Siswa",
    "Kelas",
    "Kategori",
    ...allDates,
    "Total Hadir",
    "Total Target",
    "Nilai Sholat Jum'at",
    "Nilai Akhir",
    "Grade",
  ];
  const dailyCols = [
    { wch: 5 },
    { wch: 14 },
    { wch: 28 },
    { wch: 10 },
    { wch: 10 },
    ...allDates.map(() => ({ wch: 14 })),
    { wch: 12 },
    { wch: 12 },
    { wch: 20 },
    { wch: 10 },
    { wch: 8 },
  ];
  const toDailyRows = (items: DailyStudentAttendance[]) => items.map((item, idx) => [
    idx + 1,
    item.studentNis || "-",
    item.studentName,
    item.className,
    item.gender === "ikhwan" ? "Ikhwan" : "Akhwat",
    ...allDates.map(d => item.dailyStatus[d] || "-"),
    item.totalAttended,
    item.totalTarget,
    jumatValue(item),
    item.score,
    item.grade,
  ]);

  const usedSheetNames = new Set<string>();
  const appendSheet = (rows: any[][], cols: { wch: number }[], name: string) => {
    const ws = XLSX.utils.aoa_to_sheet(rows);
    ws["!cols"] = cols;
    XLSX.utils.book_append_sheet(wb, ws, uniqueSheetName(name, usedSheetNames));
  };

  const sortedSummaries = [...monthlySummaries].sort(compareByClassThenName);
  const sortedDaily = [...dailyAttendances].sort(compareByClassThenName);

  // ==========================================
  // SHEET REKAP NILAI GABUNGAN (hanya jika lebih dari 1 kelas)
  // ==========================================
  if (multiClass) {
    appendSheet(
      [[`REKAPITULASI NILAI ABSENSI SHOLAT - ${title.toUpperCase()}`], [subTitle], blank, monthlyHeaders, ...toMonthlyRows(sortedSummaries)],
      monthlyCols,
      "Rekap Semua Kelas"
    );
  }

  // ==========================================
  // SHEET PER KELAS: REKAP NILAI (nama urut abjad)
  // ==========================================
  for (const group of groupByClass(sortedSummaries)) {
    appendSheet(
      [[`REKAPITULASI NILAI ABSENSI SHOLAT - KELAS ${group.className.toUpperCase()}`], [subTitle], blank, monthlyHeaders, ...toMonthlyRows(group.items)],
      monthlyCols,
      multiClass ? `Kelas ${group.className}` : "Rekap Nilai"
    );
  }

  // ==========================================
  // SHEET DETAIL TANGGAL / HARIAN (urut kelas, lalu nama)
  // ==========================================
  if (allDates.length > 0) {
    appendSheet(
      [[`DETAIL HARIAN KEHADIRAN SHOLAT - ${title.toUpperCase()}`], [subTitle], blank, dailyHeaders, ...toDailyRows(sortedDaily)],
      dailyCols,
      "Detail Tanggal"
    );
  }

  let fileSlug = `Bulan_${startMonth}_sd_${endMonth}`;
  if (startMonth === 7 && endMonth === 12) fileSlug = "Semester_Ganjil";
  else if (startMonth === 1 && endMonth === 6) fileSlug = "Semester_Genap";
  else if (startMonth === 1 && endMonth === 12) fileSlug = "1_Tahun";
  else if (startMonth === endMonth) fileSlug = `Bulan_${monthNames[startMonth - 1]}`;

  const safeFileName = `Laporan_Absen_Sholat_${fileSlug}_${year}.xlsx`;
  XLSX.writeFile(wb, safeFileName);
}

export function exportComprehensiveReportToXLSX({
  title,
  year,
  monthlySummaries,
  dailyAttendances,
  allDates,
}: {
  title: string;
  year: number;
  monthlySummaries: MonthlyStudentSummary[];
  dailyAttendances: DailyStudentAttendance[];
  allDates: string[];
}) {
  exportRangeReportToXLSX({
    title,
    year,
    startMonth: 1,
    endMonth: 12,
    monthlySummaries,
    dailyAttendances,
    allDates,
  });
}

