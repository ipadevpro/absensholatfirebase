// @vitest-environment jsdom
import { describe, it, expect, vi } from "vitest";
import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import SupervisorsList from "./SupervisorsList";
import { Supervisor } from "@/types";

vi.mock("@/lib/db/supervisors", () => ({
  deleteSupervisor: vi.fn().mockResolvedValue(undefined),
  getAllSupervisors: vi.fn().mockResolvedValue([]),
}));

vi.mock("@/app/actions/supervisor", () => ({
  createSupervisorAccount: vi.fn().mockResolvedValue({ success: true, uid: "new-sup-uid" }),
  resetSupervisorPassword: vi.fn().mockResolvedValue({ success: true }),
}));

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
  },
}));

describe("SupervisorsList", () => {
  const mockSupervisors: Supervisor[] = [
    {
      id: "sup-1",
      uid: "uid-sup-1",
      name: "Drs. H. Mulyadi",
      email: "mulyadi@pgii.sch.id",
      initialPassword: "password123",
      classes: ["7a", "7b"],
      createdAt: new Date(),
    },
    {
      id: "sup-2",
      uid: "uid-sup-2",
      name: "Hj. Nurhasanah, S.Pd",
      email: "nurhasanah@pgii.sch.id",
      classes: ["8a"],
      createdAt: new Date(),
    },
  ];

  it("renders skeleton rows while loading", () => {
    const { container } = render(<SupervisorsList initialSupervisors={[]} loading />);
    expect(screen.getByRole("button", { name: "Tambah pembina" })).toBeDefined();
    expect(container.querySelectorAll(".animate-pulse").length).toBeGreaterThan(0);
    expect(screen.queryByText("Belum ada pembina")).toBeNull();
  });

  it("renders an empty state", () => {
    render(<SupervisorsList initialSupervisors={[]} />);
    expect(screen.getByText("Belum ada pembina")).toBeDefined();
  });

  it("lists supervisors and keeps passwords hidden until asked", () => {
    render(<SupervisorsList initialSupervisors={mockSupervisors} />);
    // Nama & email tampil di daftar dan di lembar cetak
    expect(screen.getAllByText("Drs. H. Mulyadi")).toHaveLength(2);
    expect(screen.getAllByText("nurhasanah@pgii.sch.id")).toHaveLength(2);
    expect(screen.getByText("Kelas 7-A, 7-B")).toBeDefined();

    expect(screen.getAllByText("password123")).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Lihat password" }));
    expect(screen.getAllByText("password123")).toHaveLength(2);
  });

  it("explains a password that is too short instead of blocking the button", () => {
    render(<SupervisorsList initialSupervisors={mockSupervisors} />);
    fireEvent.click(screen.getByRole("button", { name: "Ganti password Drs. H. Mulyadi" }));
    fireEvent.change(screen.getByLabelText("Password baru"), { target: { value: "abc" } });
    fireEvent.click(screen.getByRole("button", { name: "Simpan password" }));
    expect(screen.getByText("Password perlu minimal 6 karakter.")).toBeDefined();
  });
});
