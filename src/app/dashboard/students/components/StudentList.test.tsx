// @vitest-environment jsdom
import { describe, it, expect, vi } from "vitest";
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { StudentList } from "./StudentList";
import { Student } from "@/types";

const students: Student[] = [
  { id: "student-1", name: "Ahmad Fauzi", classId: "7a", gender: "ikhwan", createdAt: new Date() },
  { id: "student-2", name: "Siti Aisyah", classId: "7a", gender: "akhwat", createdAt: new Date() },
];

const setup = (props: Partial<React.ComponentProps<typeof StudentList>> = {}) => {
  const handlers = {
    onSelectionChange: vi.fn(),
    onEdit: vi.fn(),
    onDelegate: vi.fn(),
    onDelete: vi.fn(),
    onClearFilters: vi.fn(),
  };
  const view = render(<StudentList students={students} selectedIds={[]} {...handlers} {...props} />);
  return { ...handlers, ...view };
};

describe("StudentList", () => {
  it("renders skeleton rows while loading", () => {
    const { container } = setup({ students: [], loading: true });
    expect(container.querySelectorAll(".animate-pulse").length).toBeGreaterThan(0);
    expect(screen.queryByText("Tidak ada siswa yang cocok")).toBeNull();
  });

  it("offers to clear filters when nothing matches", () => {
    const { onClearFilters } = setup({ students: [] });
    fireEvent.click(screen.getByRole("button", { name: "Hapus filter" }));
    expect(onClearFilters).toHaveBeenCalled();
  });

  it("names the student in every row action and passes that student on", () => {
    const { onEdit, onDelegate, onDelete } = setup();
    fireEvent.click(screen.getByRole("button", { name: "Jadikan Ahmad Fauzi koordinator" }));
    expect(onDelegate).toHaveBeenCalledWith(students[0]);
    fireEvent.click(screen.getByRole("button", { name: "Ubah Siti Aisyah" }));
    expect(onEdit).toHaveBeenCalledWith(students[1]);
    fireEvent.click(screen.getByRole("button", { name: "Hapus Ahmad Fauzi" }));
    expect(onDelete).toHaveBeenCalledWith([students[0]]);
  });

  it("selects rows and deletes only the selected ones", () => {
    const { onSelectionChange, onDelete } = setup({ selectedIds: ["student-2"] });
    fireEvent.click(screen.getByRole("checkbox", { name: "Pilih Ahmad Fauzi" }));
    expect(onSelectionChange).toHaveBeenCalledWith(["student-2", "student-1"]);
    fireEvent.click(screen.getByRole("button", { name: "Hapus 1 siswa" }));
    expect(onDelete).toHaveBeenCalledWith([students[1]]);
  });
});
