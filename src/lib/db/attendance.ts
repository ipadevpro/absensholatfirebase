import {
  collection,
  doc,
  getDoc,
  updateDoc,
  setDoc,
  onSnapshot,
  getDocs,
  query,
  where,
} from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { AttendanceStatus, Gender, Holiday, PrayerType } from "@/types";
import { format, isWeekend, subDays } from "date-fns";
import { getPrayersForDay } from "@/lib/utils";
import { isHoliday } from "@/lib/db/settings";

const ATTENDANCE_COLLECTION = "attendance";

function getAttendanceDocId(date: string, classId: string, gender: string, prayerType: string): string {
  return `${date}_${classId}_${gender}_${prayerType}`;
}

export function subscribeToAttendance(
  date: string,
  classId: string,
  gender: string,
  prayerType: string,
  callback: (statuses: Record<string, AttendanceStatus>) => void
): () => void {
  const docId = getAttendanceDocId(date, classId, gender, prayerType);
  const docRef = doc(db, ATTENDANCE_COLLECTION, docId);
  
  return onSnapshot(docRef, (docSnap) => {
    if (docSnap.exists()) {
      const data = docSnap.data();
      if (data.statuses) {
        callback(data.statuses);
      } else if (data.presentStudents) {
        // Migration logic for old data
        const statuses: Record<string, AttendanceStatus> = {};
        data.presentStudents.forEach((id: string) => {
          statuses[id] = "hadir";
        });
        callback(statuses);
      } else {
        callback({});
      }
    } else {
      callback({});
    }
  });
}

export async function updateStudentStatus(
  date: string,
  classId: string,
  gender: string,
  prayerType: string,
  studentId: string,
  status: AttendanceStatus
): Promise<void> {
  const docId = getAttendanceDocId(date, classId, gender, prayerType);
  const docRef = doc(db, ATTENDANCE_COLLECTION, docId);
  const docSnap = await getDoc(docRef);

  if (docSnap.exists()) {
    await updateDoc(docRef, {
      [`statuses.${studentId}`]: status,
      updatedAt: new Date(),
    });
  } else {
    await setDoc(docRef, {
      date,
      classId,
      gender,
      prayerType,
      statuses: {
        [studentId]: status,
      },
      updatedAt: new Date(),
    });
  }
}

export async function saveAttendanceRecord(
  date: string,
  classId: string,
  gender: string,
  prayerType: string,
  statuses: Record<string, AttendanceStatus>
): Promise<void> {
  const docId = getAttendanceDocId(date, classId, gender, prayerType);
  const docRef = doc(db, ATTENDANCE_COLLECTION, docId);
  
  await setDoc(docRef, {
    date,
    classId,
    gender,
    prayerType,
    statuses,
    updatedAt: new Date(),
  });
}

export interface AttendanceSchedule {
  date: string;
  prayer: PrayerType;
}

export interface AttendanceDoc {
  date: string;
  classId: string;
  gender: Gender;
  prayerType: PrayerType;
  statuses?: Record<string, AttendanceStatus>;
}

/** Catatan satu kelas & kategori dalam rentang tanggal (memakai index classId+gender+date). */
export async function getAttendanceInRange(
  classId: string,
  gender: string,
  startDate: string,
  endDate: string
): Promise<AttendanceDoc[]> {
  const snapshot = await getDocs(
    query(
      collection(db, ATTENDANCE_COLLECTION),
      where("classId", "==", classId),
      where("gender", "==", gender),
      where("date", ">=", startDate),
      where("date", "<=", endDate)
    )
  );
  return snapshot.docs.map((d) => d.data() as AttendanceDoc);
}

/** Semua catatan pada satu tanggal, sebagai kumpulan kunci dari `scheduleKey`. */
export async function getFilledSchedules(date: string): Promise<Set<string>> {
  const snapshot = await getDocs(
    query(collection(db, ATTENDANCE_COLLECTION), where("date", "==", date))
  );
  return new Set(snapshot.docs.map((d) => d.id));
}

export { getAttendanceDocId as scheduleKey };

/** Berapa hari ke belakang (termasuk hari ini) yang diperiksa untuk absensi terlewat. */
export const MISSING_WINDOW_DAYS = 5;

/** Jadwal sekolah yang belum punya catatan, dari hari ini mundur sampai MISSING_WINDOW_DAYS. */
export function findMissingSchedules({
  records,
  gender,
  today,
  startDate,
  holidays,
}: {
  records: Pick<AttendanceDoc, "date" | "prayerType">[];
  gender: Gender;
  today: Date;
  startDate: string | null;
  holidays: Holiday[];
}): AttendanceSchedule[] {
  const filled = new Set(records.map((r) => `${r.date}_${r.prayerType}`));
  const missing: AttendanceSchedule[] = [];
  for (let i = 0; i < MISSING_WINDOW_DAYS; i++) {
    const day = subDays(today, i);
    const date = format(day, "yyyy-MM-dd");
    if (isWeekend(day) || (startDate && date < startDate) || isHoliday(date, holidays)) continue;
    for (const prayer of getPrayersForDay(gender, day)) {
      if (!filled.has(`${date}_${prayer}`)) missing.push({ date, prayer });
    }
  }
  return missing;
}
