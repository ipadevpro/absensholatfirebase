// @vitest-environment jsdom
import { describe, it, expect, vi } from "vitest";
import React from "react";
import { render, screen, fireEvent, within } from "@testing-library/react";
import { AttendanceList } from "./AttendanceList";
import { Student } from "@/types";

const student = (id: string, name: string, gender: Student["gender"] = "ikhwan"): Student => ({
  id,
  name,
  classId: "7a",
  gender,
  createdAt: new Date(),
});
const students = [student("student-1", "Ahmad Fauzi"), student("student-2", "Budi Santoso")];

describe("AttendanceList", () => {
  it("renders skeleton rows while loading", () => {
    const { container } = render(
      <AttendanceList students={[]} studentStatuses={{}} onStatusChange={vi.fn()} gender="ikhwan" loading />
    );
    expect(container.querySelectorAll(".animate-pulse").length).toBeGreaterThan(0);
    expect(screen.queryByRole("radio")).toBeNull();
  });

  it("explains an empty class", () => {
    render(<AttendanceList students={[]} studentStatuses={{}} onStatusChange={vi.fn()} gender="ikhwan" />);
    expect(screen.getByText("Belum ada siswa")).toBeDefined();
  });

  it("reports the chosen status for the right student", () => {
    const onStatusChange = vi.fn();
    render(
      <AttendanceList
        students={students}
        studentStatuses={{ "student-1": "hadir" }}
        onStatusChange={onStatusChange}
        gender="ikhwan"
      />
    );
    const ahmad = within(screen.getByRole("radiogroup", { name: "Ahmad Fauzi" }));
    const budi = within(screen.getByRole("radiogroup", { name: "Budi Santoso" }));
    expect((ahmad.getByRole("radio", { name: "Hadir" }) as HTMLInputElement).checked).toBe(true);
    expect((ahmad.getByRole("radio", { name: "Sakit" }) as HTMLInputElement).checked).toBe(false);

    fireEvent.click(budi.getByRole("radio", { name: "Sakit" }));
    expect(onStatusChange).toHaveBeenCalledWith("student-2", "sakit");
  });

  it("offers Haid only for akhwat", () => {
    const props = { studentStatuses: {}, onStatusChange: vi.fn() };
    const { unmount } = render(<AttendanceList {...props} students={students} gender="ikhwan" />);
    expect(screen.queryByRole("radio", { name: "Haid" })).toBeNull();
    unmount();
    render(<AttendanceList {...props} students={[student("s", "Fatimah Zahra", "akhwat")]} gender="akhwat" />);
    expect(screen.getByRole("radio", { name: "Haid" })).toBeDefined();
  });

  it("marks only students without a status after a save attempt", () => {
    render(
      <AttendanceList
        students={students}
        studentStatuses={{ "student-1": "sakit" }}
        onStatusChange={vi.fn()}
        gender="ikhwan"
        showMissing
      />
    );
    expect(screen.getAllByText("Belum ditandai")).toHaveLength(1);
  });

  it("disables every option when locked", () => {
    render(<AttendanceList students={students} studentStatuses={{}} onStatusChange={vi.fn()} gender="ikhwan" disabled />);
    expect(screen.getAllByRole("radio").every((r) => (r as HTMLInputElement).disabled)).toBe(true);
  });
});
