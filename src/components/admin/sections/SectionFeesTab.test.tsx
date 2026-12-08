/**
 * SectionFeesTab Component Tests
 *
 * Tests for fee structures, student fee status, and bulk assign within a section.
 */

import { describe, it, expect } from "vitest";
import { render, screen, userEvent } from "@/test-utils";
import { waitFor } from "@testing-library/react";
import { SectionFeesTab } from "./SectionFeesTab";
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

describe("SectionFeesTab", () => {
  it("should render loading state initially", () => {
    render(<SectionFeesTab section={mockSection} />);

    const spinner = document.querySelector(".animate-spin");
    expect(spinner).toBeInTheDocument();
  });

  it("should display summary cards after loading", async () => {
    render(<SectionFeesTab section={mockSection} />);

    // Summary card labels appear within a specific structure
    await waitFor(() => {
      // "Collected" only appears in summary cards, not duplicated elsewhere
      expect(screen.getByText("Collected")).toBeInTheDocument();
    });
    // All four summary cards should be present (use getAllByText for labels that also appear in filter/table)
    expect(screen.getAllByText("Pending").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("Overdue").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("Paid").length).toBeGreaterThanOrEqual(1);
  });

  it("should display fee structures section header", async () => {
    render(<SectionFeesTab section={mockSection} />);

    await waitFor(() => {
      expect(screen.getByText("Grade Fee Structures")).toBeInTheDocument();
    });
  });

  it("should display fee structure names from MSW", async () => {
    render(<SectionFeesTab section={mockSection} />);

    // MSW returns "Tuition - Class 5" and "Exam - Class 5"
    // "Tuition - Class 5" appears in both structures list and student fee table
    await waitFor(() => {
      expect(screen.getAllByText("Tuition - Class 5").length).toBeGreaterThanOrEqual(1);
    });
    expect(screen.getAllByText("Exam - Class 5").length).toBeGreaterThanOrEqual(1);
  });

  it("should show Bulk Assign button", async () => {
    render(<SectionFeesTab section={mockSection} />);

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /bulk assign/i })).toBeInTheDocument();
    });
  });

  it("should toggle bulk assign form when clicking Bulk Assign", async () => {
    const user = userEvent.setup();
    render(<SectionFeesTab section={mockSection} />);

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /bulk assign/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /bulk assign/i }));

    // Form should show fee structure dropdown and date inputs
    await waitFor(() => {
      expect(screen.getByText("Fee Structure")).toBeInTheDocument();
    });
    expect(screen.getByText("Period Start")).toBeInTheDocument();
    expect(screen.getByText("Period End")).toBeInTheDocument();
    // "Due Date" appears in both bulk form label and table header - use getAllByText
    expect(screen.getAllByText("Due Date").length).toBeGreaterThanOrEqual(2);
  });

  it("should show cancel button in bulk assign form", async () => {
    const user = userEvent.setup();
    render(<SectionFeesTab section={mockSection} />);

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /bulk assign/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /bulk assign/i }));

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /cancel/i })).toBeInTheDocument();
    });
  });

  it("should close bulk assign form when clicking Cancel", async () => {
    const user = userEvent.setup();
    render(<SectionFeesTab section={mockSection} />);

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /bulk assign/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /bulk assign/i }));

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /cancel/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /cancel/i }));

    // Form should be hidden
    await waitFor(() => {
      expect(screen.queryByText("Fee Structure")).not.toBeInTheDocument();
    });
  });

  it("should display Student Fee Status section", async () => {
    render(<SectionFeesTab section={mockSection} />);

    await waitFor(() => {
      expect(screen.getByText("Student Fee Status")).toBeInTheDocument();
    });
  });

  it("should display student names in fee table", async () => {
    render(<SectionFeesTab section={mockSection} />);

    // MSW returns John Doe and Jane Smith
    await waitFor(() => {
      expect(screen.getByText("John Doe")).toBeInTheDocument();
    });
    expect(screen.getByText("Jane Smith")).toBeInTheDocument();
  });

  it("should display fee status badges", async () => {
    render(<SectionFeesTab section={mockSection} />);

    await waitFor(() => {
      // John Doe: paid, Jane Smith: partial + overdue
      // "Paid" appears in summary card, table header, filter option, and status badge
      const paidElements = screen.getAllByText("Paid");
      expect(paidElements.length).toBeGreaterThanOrEqual(2);
    });
    // Jane Smith is_overdue: true so shows "Overdue" badge
    // "Overdue" appears in summary card, filter option, and status badge
    const overdueElements = screen.getAllByText("Overdue");
    expect(overdueElements.length).toBeGreaterThanOrEqual(2);
  });

  it("should show status filter dropdown", async () => {
    render(<SectionFeesTab section={mockSection} />);

    await waitFor(() => {
      expect(screen.getByDisplayValue("All Status")).toBeInTheDocument();
    });
  });

  it("should display fee table column headers", async () => {
    render(<SectionFeesTab section={mockSection} />);

    await waitFor(() => {
      expect(screen.getByText("Student")).toBeInTheDocument();
    });
    expect(screen.getByText("Fee")).toBeInTheDocument();
    expect(screen.getByText("Amount")).toBeInTheDocument();
    // "Paid" appears as both a summary card label, filter option, and table header
    const paidElements = screen.getAllByText("Paid");
    expect(paidElements.length).toBeGreaterThan(0);
    expect(screen.getByText("Balance")).toBeInTheDocument();
    // "Due Date" in table header (also in bulk form if open)
    expect(screen.getAllByText("Due Date").length).toBeGreaterThanOrEqual(1);
  });

  it("should show student count info in bulk assign form", async () => {
    const user = userEvent.setup();
    render(<SectionFeesTab section={mockSection} />);

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /bulk assign/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /bulk assign/i }));

    // "30 students" appears in both info text and the submit button
    await waitFor(() => {
      const matches = screen.getAllByText(/30 students/i);
      expect(matches.length).toBeGreaterThanOrEqual(1);
    });
  });
});
