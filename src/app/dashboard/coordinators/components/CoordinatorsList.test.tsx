// @vitest-environment jsdom
import { describe, it, expect, vi } from "vitest";
import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import CoordinatorsList from "./CoordinatorsList";
import { deleteCoordinator } from "@/lib/db/coordinators";
import { Coordinator } from "@/types";

vi.mock("@/lib/db/coordinators", () => ({
  deleteCoordinator: vi.fn().mockResolvedValue(undefined),
  getAllCoordinators: vi.fn().mockResolvedValue([]),
}));

vi.mock("@/app/actions/coordinator", () => ({
  createCoordinatorAccount: vi.fn().mockResolvedValue({ success: true, uid: "new-uid" }),
}));

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

describe("CoordinatorsList", () => {
  const mockCoordinators: Coordinator[] = [
    {
      id: "coord-1",
      uid: "uid-coord-1",
      name: "Ustadz Ali",
      classId: "7a",
      gender: "ikhwan",
      createdAt: new Date(),
    },
    {
      id: "coord-2",
      uid: "uid-coord-2",
      name: "Ustadzah Fatimah",
      classId: "7b",
      gender: "akhwat",
      createdAt: new Date(),
    },
  ];

  it("renders skeleton rows while loading", () => {
    const { container } = render(<CoordinatorsList initialCoordinators={[]} loading />);
    expect(screen.getByRole("button", { name: "Tambah koordinator" })).toBeDefined();
    expect(container.querySelectorAll(".animate-pulse").length).toBeGreaterThan(0);
    expect(screen.queryByText("Belum ada koordinator")).toBeNull();
  });

  it("renders an empty state with one way forward", () => {
    render(<CoordinatorsList initialCoordinators={[]} />);
    expect(screen.getByText("Belum ada koordinator")).toBeDefined();
    expect(screen.getAllByRole("button", { name: "Tambah koordinator" })).toHaveLength(1);
  });

  it("finds coordinators by name or class", () => {
    render(<CoordinatorsList initialCoordinators={mockCoordinators} />);
    expect(screen.getByText("Ustadz Ali")).toBeDefined();
    fireEvent.change(screen.getByLabelText("Cari koordinator"), { target: { value: "7-B" } });
    expect(screen.queryByText("Ustadz Ali")).toBeNull();
    expect(screen.getByText("Ustadzah Fatimah")).toBeDefined();
  });

  it("names the coordinator before deleting", async () => {
    render(<CoordinatorsList initialCoordinators={mockCoordinators} />);
    fireEvent.click(screen.getByRole("button", { name: "Hapus koordinator Ustadz Ali" }));
    expect(screen.getByRole("alertdialog", { name: "Hapus koordinator Ustadz Ali?" })).toBeDefined();
    expect(deleteCoordinator).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Hapus koordinator" }));
    await waitFor(() => expect(deleteCoordinator).toHaveBeenCalledWith("coord-1"));
    await waitFor(() => expect(screen.queryByText("Ustadz Ali")).toBeNull());
  });
});
