/**
 * SubjectsTeachersTab Component Tests
 *
 * Tests for subject-teacher assignment management within a section.
 */

import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, userEvent } from "@/test-utils";
import { waitFor } from "@testing-library/react";
import { SubjectsTeachersTab } from "./SubjectsTeachersTab";
import type { Section } from "../../../services/api/academicsApi";

const mockSection: Section = {
  id: "section-1",
  grade: "grade-5",
  grade_name: "Class 5",
  grade_number: 5,
  name: "A",
  full_name: "Class 5 - A",
  capacity: 35,
  room_layout: "layout-1",
  room_layout_info: { id: "layout-1", name: "Room 101", rows: 5, columns: 7, total_seats: 35 },
  academic_year: "ay-2025-26",
  academic_year_name: "2025-26",
  student_count: 30,
  capacity_utilization: 85.7,
  capacity_status: "available",
  is_active: true,
  created_at: "2025-01-01T00:00:00Z",
  updated_at: "2025-01-01T00:00:00Z",
};

describe("SubjectsTeachersTab", () => {
  it("should render loading state initially", () => {
    render(<SubjectsTeachersTab section={mockSection} />);

    // Loading spinner should be present (animated div)
    const spinner = document.querySelector(".animate-spin");
    expect(spinner).toBeInTheDocument();
  });

  it("should display subjects table after loading", async () => {
    render(<SubjectsTeachersTab section={mockSection} />);

    // Wait for subjects to load from MSW handlers (grade endpoint returns subjects)
    await waitFor(() => {
      expect(screen.getByText("Subjects & Teachers")).toBeInTheDocument();
    });

    // Should show subject names from the grade endpoint
    await waitFor(() => {
      expect(screen.getByText("Mathematics")).toBeInTheDocument();
    });
    expect(screen.getByText("Science")).toBeInTheDocument();
    expect(screen.getByText("English")).toBeInTheDocument();
  });

  it("should show table column headers", async () => {
    render(<SubjectsTeachersTab section={mockSection} />);

    await waitFor(() => {
      expect(screen.getByText("Subject")).toBeInTheDocument();
    });
    expect(screen.getByText("Code")).toBeInTheDocument();
    expect(screen.getByText("Teacher")).toBeInTheDocument();
    expect(screen.getByText("Periods/Week")).toBeInTheDocument();
    expect(screen.getByText("Actions")).toBeInTheDocument();
  });

  it("should show assigned teacher names", async () => {
    render(<SubjectsTeachersTab section={mockSection} />);

    // MSW handlers return Mrs. Sharma assigned to Mathematics and Mr. Patel to Science
    await waitFor(() => {
      expect(screen.getByText("Mrs. Sharma")).toBeInTheDocument();
    });
    expect(screen.getByText("Mr. Patel")).toBeInTheDocument();
  });

  it("should show 'Not assigned' for unassigned subjects", async () => {
    render(<SubjectsTeachersTab section={mockSection} />);

    // English is not assigned in MSW handlers
    await waitFor(() => {
      expect(screen.getByText("Not assigned")).toBeInTheDocument();
    });
  });

  it("should show assignment count", async () => {
    render(<SubjectsTeachersTab section={mockSection} />);

    await waitFor(() => {
      expect(screen.getByText("(2/3 assigned)")).toBeInTheDocument();
    });
  });

  it("should show Assign button for unassigned subjects", async () => {
    render(<SubjectsTeachersTab section={mockSection} />);

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /assign/i })).toBeInTheDocument();
    });
  });

  it("should show edit and delete buttons for assigned subjects", async () => {
    render(<SubjectsTeachersTab section={mockSection} />);

    await waitFor(() => {
      expect(screen.getByText("Mrs. Sharma")).toBeInTheDocument();
    });

    // There should be Edit and Remove buttons (via title attributes)
    const editButtons = screen.getAllByTitle("Edit");
    const removeButtons = screen.getAllByTitle("Remove");
    expect(editButtons.length).toBeGreaterThan(0);
    expect(removeButtons.length).toBeGreaterThan(0);
  });

  it("should open assign form when clicking Assign button", async () => {
    const user = userEvent.setup();
    render(<SubjectsTeachersTab section={mockSection} />);

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /assign/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /assign/i }));

    // Should show teacher select dropdown and Save/Cancel buttons
    await waitFor(() => {
      expect(screen.getByText("Select teacher...")).toBeInTheDocument();
    });
    expect(screen.getByRole("button", { name: /save/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /cancel/i })).toBeInTheDocument();
  });

  it("should close assign form when clicking Cancel", async () => {
    const user = userEvent.setup();
    render(<SubjectsTeachersTab section={mockSection} />);

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /assign/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /assign/i }));

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /cancel/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /cancel/i }));

    // Form should be closed, Assign button should be back
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /assign/i })).toBeInTheDocument();
    });
  });

  it("should show periods/week for assigned teachers", async () => {
    render(<SubjectsTeachersTab section={mockSection} />);

    // MSW returns periods_per_week: 6 for Mathematics and 5 for Science
    await waitFor(() => {
      expect(screen.getByText("6")).toBeInTheDocument();
    });
    expect(screen.getByText("5")).toBeInTheDocument();
  });

  it("should show dash for unassigned subject periods", async () => {
    render(<SubjectsTeachersTab section={mockSection} />);

    // English is not assigned, should show —
    await waitFor(() => {
      expect(screen.getByText("—")).toBeInTheDocument();
    });
  });
});
