// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import React from "react";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { AttendanceRecorder } from "./AttendanceRecorder";
import { saveAttendanceRecord, subscribeToAttendance } from "@/lib/db/attendance";

vi.mock("@/lib/db/students", () => ({
  getStudentsByClass: vi.fn().mockResolvedValue([
    { id: "a", name: "Ahmad", classId: "7a", gender: "ikhwan" },
    { id: "b", name: "Budi", classId: "7a", gender: "ikhwan" },
    { id: "c", name: "Cici", classId: "7a", gender: "akhwat" },
  ]),
}));
vi.mock("@/lib/db/settings", () => ({ getHolidays: vi.fn().mockResolvedValue([]), isHoliday: () => undefined }));
vi.mock("@/lib/db/attendance", () => ({
  scheduleKey: (...parts: string[]) => parts.join("_"),
  saveAttendanceRecord: vi.fn().mockResolvedValue(undefined),
  subscribeToAttendance: vi.fn(),
}));

const props = {
  classId: "7a",
  gender: "ikhwan" as const,
  date: "2026-12-24",
  prayer: "zuhur" as const,
  prayers: ["zuhur" as const, "ashar" as const],
  onPrayerChange: vi.fn(),
  userRole: "coordinator",
};
const choose = (name: string, status: string) =>
  fireEvent.click(within(screen.getByRole("radiogroup", { name })).getByRole("radio", { name: status }));
const isChecked = (name: string, status: string) =>
  (within(screen.getByRole("radiogroup", { name })).getByRole("radio", { name: status }) as HTMLInputElement).checked;

describe("AttendanceRecorder", () => {
  let push: (statuses: Record<string, any>) => void;

  beforeEach(() => {
    vi.clearAllMocks();
    window.sessionStorage.clear();
    Element.prototype.scrollIntoView = vi.fn();
    vi.mocked(subscribeToAttendance).mockImplementation((_d, _c, _g, _p, cb) => {
      push = cb;
      cb({});
      return () => {};
    });
  });

  it("keeps Sakit when marking the rest present, then saves both", async () => {
    render(<AttendanceRecorder {...props} />);
    await screen.findByText("Ahmad");
    expect(screen.queryByText("Cici")).toBeNull();

    choose("Ahmad", "Sakit");
    fireEvent.click(screen.getByRole("button", { name: "Tandai sisanya hadir" }));
    expect(isChecked("Ahmad", "Sakit")).toBe(true);
    expect(isChecked("Budi", "Hadir")).toBe(true);

    fireEvent.click(screen.getByRole("button", { name: "Simpan absensi" }));
    await waitFor(() =>
      expect(saveAttendanceRecord).toHaveBeenCalledWith("2026-12-24", "7a", "ikhwan", "zuhur", { a: "sakit", b: "hadir" })
    );
    expect(await screen.findByText("Tersimpan")).toBeDefined();
  });

  it("does not save an incomplete list and points to the missing student", async () => {
    render(<AttendanceRecorder {...props} />);
    await screen.findByText("Ahmad");
    choose("Ahmad", "Hadir");
    fireEvent.click(screen.getByRole("button", { name: "Simpan absensi" }));
    expect(saveAttendanceRecord).not.toHaveBeenCalled();
    expect(screen.getByText("1 siswa belum ditandai")).toBeDefined();
  });

  it("keeps unsaved marks when another device saves the same schedule", async () => {
    render(<AttendanceRecorder {...props} />);
    await screen.findByText("Ahmad");
    choose("Ahmad", "Izin");
    act(() => push({ a: "hadir", b: "alpa" }));
    expect(isChecked("Ahmad", "Izin")).toBe(true);
    expect(isChecked("Budi", "Alpa")).toBe(true);
  });

  it("restores unsaved marks after switching prayer and back", async () => {
    const { rerender } = render(<AttendanceRecorder {...props} />);
    await screen.findByText("Ahmad");
    choose("Ahmad", "Sakit");
    rerender(<AttendanceRecorder {...props} prayer="ashar" />);
    expect(isChecked("Ahmad", "Sakit")).toBe(false);
    rerender(<AttendanceRecorder {...props} prayer="zuhur" />);
    expect(isChecked("Ahmad", "Sakit")).toBe(true);
  });
});
