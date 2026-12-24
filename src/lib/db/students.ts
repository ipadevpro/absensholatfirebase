import {
  collection,
  addDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  doc,
  query,
  where,
  writeBatch,
} from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { Student } from "@/types";

const STUDENTS_COLLECTION = "students";

// Firestore menolak field bernilai undefined (mis. NIS yang dikosongkan)
function withoutUndefined<T extends object>(data: T): T {
  return Object.fromEntries(Object.entries(data).filter(([, v]) => v !== undefined)) as T;
}

export async function getStudentsByClass(classId: string): Promise<Student[]> {
  const q = query(collection(db, STUDENTS_COLLECTION), where("classId", "==", classId));
  const snapshot = await getDocs(q);
  const students = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as Student));
  return students.sort((a, b) => a.name.localeCompare(b.name, "id"));
}

export async function getAllStudents(): Promise<Student[]> {
  const snapshot = await getDocs(collection(db, STUDENTS_COLLECTION));
  const students = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as Student));
  return students.sort((a, b) => a.name.localeCompare(b.name, "id"));
}

export async function addStudent(student: Omit<Student, "id" | "createdAt">): Promise<string> {
  const docRef = await addDoc(collection(db, STUDENTS_COLLECTION), {
    ...withoutUndefined(student),
    createdAt: new Date(),
  });
  return docRef.id;
}

export async function updateStudent(id: string, data: Partial<Student>): Promise<void> {
  await updateDoc(doc(db, STUDENTS_COLLECTION, id), withoutUndefined(data));
}

export async function deleteStudent(id: string): Promise<void> {
  await deleteDoc(doc(db, STUDENTS_COLLECTION, id));
}

export async function deleteStudents(ids: string[]): Promise<void> {
  const batch = writeBatch(db);
  ids.forEach((id) => {
    batch.delete(doc(db, STUDENTS_COLLECTION, id));
  });
  await batch.commit();
}

export async function bulkUpdateStudentNIS(updates: Array<{ id: string; nis: string }>): Promise<number> {
  const chunkSize = 400;
  let updatedCount = 0;
  for (let i = 0; i < updates.length; i += chunkSize) {
    const chunk = updates.slice(i, i + chunkSize);
    const batch = writeBatch(db);
    chunk.forEach(({ id, nis }) => {
      batch.update(doc(db, STUDENTS_COLLECTION, id), { nis });
      updatedCount++;
    });
    await batch.commit();
  }
  return updatedCount;
}