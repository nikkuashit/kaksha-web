/**
 * SectionExamsTab Component Tests
 *
 * Tests for the exams listing and creation within a section.
 */

import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, userEvent } from "@/test-utils";
import { waitFor } from "@testing-library/react";
import { SectionExamsTab } from "./SectionExamsTab";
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

describe("SectionExamsTab", () => {
  it("should render loading state initially", () => {
    render(<SectionExamsTab section={mockSection} />);

    const spinner = document.querySelector(".animate-spin");
    expect(spinner).toBeInTheDocument();
  });

  it("should display exams header and count after loading", async () => {
    render(<SectionExamsTab section={mockSection} />);

    await waitFor(() => {
      expect(screen.getByText("Exams")).toBeInTheDocument();
    });

    // MSW returns 2 exams
    expect(screen.getByText("(2 total)")).toBeInTheDocument();
  });

  it("should show Create Exam button", async () => {
    render(<SectionExamsTab section={mockSection} />);

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /create exam/i })).toBeInTheDocument();
    });
  });

  it("should display exam names in table", async () => {
    render(<SectionExamsTab section={mockSection} />);

    await waitFor(() => {
      expect(screen.getByText("Unit Test 1 - Mathematics")).toBeInTheDocument();
    });
    expect(screen.getByText("Unit Test 1 - Science")).toBeInTheDocument();
  });

  it("should display exam type names", async () => {
    render(<SectionExamsTab section={mockSection} />);

    await waitFor(() => {
      // Both exams are "Unit Test" type
      const unitTestCells = screen.getAllByText("Unit Test");
      expect(unitTestCells.length).toBeGreaterThan(0);
    });
  });

  it("should display subject names", async () => {
    render(<SectionExamsTab section={mockSection} />);

    // "Mathematics" appears in both exam name ("Unit Test 1 - Mathematics") and subject_name cell,
    // plus possibly in subject filter dropdown
    await waitFor(() => {
      const mathElements = screen.getAllByText(/Mathematics/);
      expect(mathElements.length).toBeGreaterThanOrEqual(1);
    });
    const sciElements = screen.getAllByText(/Science/);
    expect(sciElements.length).toBeGreaterThanOrEqual(1);
  });

  it("should display max marks", async () => {
    render(<SectionExamsTab section={mockSection} />);

    await waitFor(() => {
      // Both exams have max_marks: 25
      const marks = screen.getAllByText("25");
      expect(marks.length).toBeGreaterThan(0);
    });
  });

  it("should display marks entry counts", async () => {
    render(<SectionExamsTab section={mockSection} />);

    await waitFor(() => {
      // exam-1: 10/30, exam-2: 30/30
      expect(screen.getByText("10/30")).toBeInTheDocument();
    });
    expect(screen.getByText("30/30")).toBeInTheDocument();
  });

  it("should show status badges", async () => {
    render(<SectionExamsTab section={mockSection} />);

    await waitFor(() => {
      // exam-1 is draft (not published, not locked)
      expect(screen.getByText("Draft")).toBeInTheDocument();
    });
    // exam-2 is locked (is_locked: true)
    expect(screen.getByText("Locked")).toBeInTheDocument();
  });

  it("should show table column headers", async () => {
    render(<SectionExamsTab section={mockSection} />);

    await waitFor(() => {
      expect(screen.getByText("Exam")).toBeInTheDocument();
    });
    expect(screen.getByText("Type")).toBeInTheDocument();
    expect(screen.getByText("Subject")).toBeInTheDocument();
    expect(screen.getByText("Max Marks")).toBeInTheDocument();
    expect(screen.getByText("Date")).toBeInTheDocument();
    expect(screen.getByText("Marks Entry")).toBeInTheDocument();
    expect(screen.getByText("Status")).toBeInTheDocument();
  });

  it("should show filter dropdowns when exams exist", async () => {
    render(<SectionExamsTab section={mockSection} />);

    await waitFor(() => {
      expect(screen.getByDisplayValue("All Exam Types")).toBeInTheDocument();
    });
    expect(screen.getByDisplayValue("All Subjects")).toBeInTheDocument();
  });

  it("should open create exam modal when clicking Create Exam", async () => {
    const user = userEvent.setup();
    render(<SectionExamsTab section={mockSection} />);

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /create exam/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /create exam/i }));

    // Modal should appear - ExamModal typically has a title like "Create Exam" or form fields
    await waitFor(() => {
      // The modal uses "Create Exam" as title or contains exam form fields
      const dialog = document.querySelector("[role='dialog']") || document.querySelector(".fixed");
      expect(dialog).toBeTruthy();
    });
  });
});
