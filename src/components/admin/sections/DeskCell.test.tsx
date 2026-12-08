/**
 * Unit tests for DeskCell component.
 *
 * Tests cover:
 * - Rendering active desks with students
 * - Rendering inactive desks (aisles)
 * - Student photo display vs initials fallback
 * - Empty slot rendering
 * - Drag and drop interactions
 * - Swap/unassign button interactions
 */

import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@/test-utils";
import { DeskCell } from "./DeskCell";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { Desk, SeatingAssignment } from "../../../services/api/academicsApi";

// Wrapper for TooltipProvider since DeskCell uses Tooltip component
const renderWithTooltip = (ui: React.ReactElement) => {
  return render(<TooltipProvider>{ui}</TooltipProvider>);
};

const createDesk = (overrides: Partial<Desk> = {}): Desk => ({
  id: "desk-1",
  room_layout: "layout-1",
  row: 0,
  column: 0,
  capacity: 2,
  is_active: true,
  label: "R1-C1",
  ...overrides,
});

const createAssignment = (
  overrides: Partial<SeatingAssignment> = {}
): SeatingAssignment => ({
  id: "assignment-1",
  section: "section-1",
  desk: "desk-1",
  student: "student-1",
  position: 1,
  student_info: {
    id: "student-1",
    first_name: "John",
    last_name: "Doe",
    roll_number: "01",
    admission_number: "SVP25001",
    gender: "male",
    photo_url: null,
  },
  desk_info: {
    id: "desk-1",
    row: 0,
    column: 0,
    capacity: 2,
    label: "R1-C1",
  },
  created_at: "2025-01-01T00:00:00Z",
  updated_at: "2025-01-01T00:00:00Z",
  ...overrides,
});

const defaultProps = {
  desk: createDesk(),
  assignments: [] as SeatingAssignment[],
  swapSource: null,
  onSwapClick: vi.fn(),
  onEmptySlotClick: vi.fn(),
  onUnassign: vi.fn(),
  onDrop: vi.fn(),
};

describe("DeskCell", () => {
  it("renders inactive desk as aisle", () => {
    renderWithTooltip(
      <DeskCell {...defaultProps} desk={createDesk({ is_active: false })} />
    );

    expect(screen.getByText("Aisle")).toBeInTheDocument();
  });

  it("renders desk label", () => {
    renderWithTooltip(<DeskCell {...defaultProps} desk={createDesk({ label: "" })} />);

    // Component uses R{row+1}C{column+1} format - row=0, col=0 → R1C1
    expect(screen.getByText("R1C1")).toBeInTheDocument();
  });

  it("renders custom desk label when provided", () => {
    renderWithTooltip(
      <DeskCell {...defaultProps} desk={createDesk({ label: "Front Row" })} />
    );

    expect(screen.getByText("Front Row")).toBeInTheDocument();
  });

  it("renders empty slots for unoccupied desk", () => {
    renderWithTooltip(
      <DeskCell {...defaultProps} desk={createDesk({ capacity: 2 })} />
    );

    // Component uses aria-label instead of title for accessibility
    const buttons = screen.getAllByLabelText(/Empty seat at/);
    expect(buttons).toHaveLength(2);
  });

  it("renders student initials when no photo", () => {
    const assignment = createAssignment({
      student_info: {
        id: "student-1",
        first_name: "John",
        last_name: "Doe",
        roll_number: "01",
        admission_number: "SVP25001",
        gender: "male",
        photo_url: null,
      },
    });

    renderWithTooltip(
      <DeskCell {...defaultProps} assignments={[assignment]} />
    );

    expect(screen.getByText("JD")).toBeInTheDocument();
    expect(screen.getByText("01")).toBeInTheDocument();
  });

  it("renders student photo when photo_url is provided", () => {
    const assignment = createAssignment({
      student_info: {
        id: "student-1",
        first_name: "John",
        last_name: "Doe",
        roll_number: "01",
        admission_number: "SVP25001",
        gender: "male",
        photo_url: "http://localhost:8000/media/students/photos/john.jpg",
      },
    });

    const { container } = renderWithTooltip(
      <DeskCell {...defaultProps} assignments={[assignment]} />
    );

    // Component uses empty alt for decorative images (accessibility pattern)
    const img = container.querySelector("img");
    expect(img).toBeInTheDocument();
    expect(img).toHaveAttribute(
      "src",
      "http://localhost:8000/media/students/photos/john.jpg"
    );
    // Initials should NOT be present
    expect(screen.queryByText("JD")).not.toBeInTheDocument();
  });

  it("renders roll number on assigned seats", () => {
    const assignment = createAssignment({
      student_info: {
        id: "student-1",
        first_name: "Jane",
        last_name: "Smith",
        roll_number: "05",
        admission_number: "SVP25005",
        gender: "male",
        photo_url: null,
      },
    });

    renderWithTooltip(
      <DeskCell {...defaultProps} assignments={[assignment]} />
    );

    expect(screen.getByText("05")).toBeInTheDocument();
  });

  it("renders aria-label with full name and roll number", () => {
    const assignment = createAssignment({
      student_info: {
        id: "student-1",
        first_name: "Jane",
        last_name: "Smith",
        roll_number: "05",
        admission_number: "SVP25005",
        gender: "male",
        photo_url: null,
      },
    });

    renderWithTooltip(
      <DeskCell {...defaultProps} assignments={[assignment]} />
    );

    // Component uses aria-label for accessibility
    const button = screen.getByLabelText(/Jane Smith, Roll 05/);
    expect(button).toBeInTheDocument();
  });

  it("calls onSwapClick when clicking an assigned student", () => {
    const onSwapClick = vi.fn();
    const assignment = createAssignment();

    renderWithTooltip(
      <DeskCell
        {...defaultProps}
        assignments={[assignment]}
        onSwapClick={onSwapClick}
      />
    );

    const button = screen.getByLabelText(/John Doe, Roll 01/);
    fireEvent.click(button);

    expect(onSwapClick).toHaveBeenCalledWith("assignment-1");
  });

  it("calls onEmptySlotClick when clicking empty slot", () => {
    const onEmptySlotClick = vi.fn();

    renderWithTooltip(
      <DeskCell
        {...defaultProps}
        desk={createDesk({ capacity: 1 })}
        onEmptySlotClick={onEmptySlotClick}
      />
    );

    const button = screen.getByLabelText(/Empty seat at/);
    fireEvent.click(button);

    expect(onEmptySlotClick).toHaveBeenCalledWith("desk-1", 1);
  });

  it("highlights swap source student", () => {
    const assignment = createAssignment();

    renderWithTooltip(
      <DeskCell
        {...defaultProps}
        assignments={[assignment]}
        swapSource="assignment-1"
      />
    );

    const button = screen.getByLabelText(/John Doe, Roll 01/);
    expect(button.className).toContain("bg-blue-600");
  });

  it("renders multiple students on a desk with capacity > 1", () => {
    const desk = createDesk({ capacity: 2 });
    const assignment1 = createAssignment({
      id: "a1",
      position: 1,
      student_info: {
        id: "s1",
        first_name: "Alice",
        last_name: "Brown",
        roll_number: "01",
        admission_number: "SVP001",
        gender: "male",
        photo_url: null,
      },
    });
    const assignment2 = createAssignment({
      id: "a2",
      position: 2,
      student_info: {
        id: "s2",
        first_name: "Bob",
        last_name: "White",
        roll_number: "02",
        admission_number: "SVP002",
        gender: "male",
        photo_url: "http://localhost:8000/media/photos/bob.jpg",
      },
    });

    renderWithTooltip(
      <DeskCell
        {...defaultProps}
        desk={desk}
        assignments={[assignment1, assignment2]}
      />
    );

    // Alice should show initials
    expect(screen.getByText("AB")).toBeInTheDocument();
    // Bob should show photo (component uses empty alt for decorative images)
    const imgs = document.querySelectorAll("img");
    expect(imgs.length).toBeGreaterThan(0);
  });

  it("handles drag start on assigned student", () => {
    const assignment = createAssignment();

    renderWithTooltip(
      <DeskCell {...defaultProps} assignments={[assignment]} />
    );

    const button = screen.getByLabelText(/John Doe, Roll 01/);
    const dataTransfer = {
      setData: vi.fn(),
      effectAllowed: "",
    };

    fireEvent.dragStart(button, { dataTransfer });

    expect(dataTransfer.setData).toHaveBeenCalledWith(
      "text/assignment-id",
      "assignment-1"
    );
    expect(dataTransfer.setData).toHaveBeenCalledWith(
      "text/student-id",
      "student-1"
    );
  });

  it("handles drop on empty slot", () => {
    const onDrop = vi.fn();

    renderWithTooltip(
      <DeskCell
        {...defaultProps}
        desk={createDesk({ capacity: 1 })}
        onDrop={onDrop}
      />
    );

    const slot = screen.getByLabelText(/Empty seat at/);
    const dataTransfer = {
      getData: vi.fn().mockReturnValueOnce("student-99").mockReturnValueOnce(""),
      dropEffect: "",
    };

    fireEvent.drop(slot, { dataTransfer });

    expect(onDrop).toHaveBeenCalledWith("desk-1", 1, "student-99");
  });

  it("shows green background when desk is fully filled", () => {
    const desk = createDesk({ capacity: 1 });
    const assignment = createAssignment({ position: 1 });

    const { container } = renderWithTooltip(
      <DeskCell {...defaultProps} desk={desk} assignments={[assignment]} />
    );

    const deskDiv = container.firstChild as HTMLElement;
    expect(deskDiv.className).toContain("bg-green-50");
  });

  it("shows amber background when desk is partially filled", () => {
    const desk = createDesk({ capacity: 2 });
    const assignment = createAssignment({ position: 1 });

    const { container } = renderWithTooltip(
      <DeskCell {...defaultProps} desk={desk} assignments={[assignment]} />
    );

    const deskDiv = container.firstChild as HTMLElement;
    expect(deskDiv.className).toContain("bg-amber-50");
  });
});
