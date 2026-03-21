/**
 * Unit tests for UnassignedPanel component.
 *
 * Tests cover:
 * - Rendering student list with count
 * - Student photo display vs initials fallback
 * - Drag start data transfer
 * - Click-to-assign workflow (arrow → row/col inputs → Go)
 * - Cancel assignment flow
 * - Validation of row/col bounds
 * - Enter key shortcut for assignment
 */

import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@/test-utils";
import { UnassignedPanel } from "./UnassignedPanel";

const createStudent = (overrides: Record<string, unknown> = {}) => ({
  id: "student-1",
  first_name: "John",
  last_name: "Doe",
  roll_number: "01",
  admission_number: "SVP25001",
  photo_url: null as string | null,
  ...overrides,
});

const defaultProps = {
  students: [createStudent()],
  maxRow: 5,
  maxCol: 6,
  onAssignToSeat: vi.fn(),
};

describe("UnassignedPanel", () => {
  it("renders student count in header", () => {
    render(<UnassignedPanel {...defaultProps} />);

    expect(screen.getByText("Unassigned (1)")).toBeInTheDocument();
  });

  it("renders multiple students count", () => {
    const students = [
      createStudent({ id: "s1", first_name: "Alice", last_name: "Brown", roll_number: "01" }),
      createStudent({ id: "s2", first_name: "Bob", last_name: "White", roll_number: "02" }),
      createStudent({ id: "s3", first_name: "Carol", last_name: "Green", roll_number: "03" }),
    ];

    render(<UnassignedPanel {...defaultProps} students={students} />);

    expect(screen.getByText("Unassigned (3)")).toBeInTheDocument();
  });

  it("renders student name and roll number", () => {
    render(<UnassignedPanel {...defaultProps} />);

    expect(screen.getByText("John Doe")).toBeInTheDocument();
    expect(screen.getByText("Roll: 01")).toBeInTheDocument();
  });

  it("renders initials when no photo", () => {
    render(<UnassignedPanel {...defaultProps} />);

    expect(screen.getByText("JD")).toBeInTheDocument();
  });

  it("renders photo when photo_url is provided", () => {
    const students = [
      createStudent({
        photo_url: "http://localhost:8000/media/students/photos/john.jpg",
      }),
    ];

    render(<UnassignedPanel {...defaultProps} students={students} />);

    const img = screen.getByAltText("John Doe");
    expect(img).toBeInTheDocument();
    expect(img).toHaveAttribute(
      "src",
      "http://localhost:8000/media/students/photos/john.jpg"
    );
    // Initials should NOT be present when photo is shown
    expect(screen.queryByText("JD")).not.toBeInTheDocument();
  });

  it("handles drag start with student id", () => {
    render(<UnassignedPanel {...defaultProps} />);

    const draggable = screen.getByText("John Doe").closest("[draggable]")!;
    const dataTransfer = {
      setData: vi.fn(),
      effectAllowed: "",
    };

    fireEvent.dragStart(draggable, { dataTransfer });

    expect(dataTransfer.setData).toHaveBeenCalledWith(
      "text/student-id",
      "student-1"
    );
  });

  it("shows row/col inputs when assign arrow is clicked", () => {
    render(<UnassignedPanel {...defaultProps} />);

    const assignButton = screen.getByTitle("Assign to seat");
    fireEvent.click(assignButton);

    expect(screen.getByPlaceholderText("Row")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Col")).toBeInTheDocument();
    expect(screen.getByText("Go")).toBeInTheDocument();
  });

  it("shows cancel button when assigning", () => {
    render(<UnassignedPanel {...defaultProps} />);

    const assignButton = screen.getByTitle("Assign to seat");
    fireEvent.click(assignButton);

    expect(screen.getByTitle("Cancel")).toBeInTheDocument();
    // Assign button should be replaced
    expect(screen.queryByTitle("Assign to seat")).not.toBeInTheDocument();
  });

  it("hides row/col inputs when cancel is clicked", () => {
    render(<UnassignedPanel {...defaultProps} />);

    const assignButton = screen.getByTitle("Assign to seat");
    fireEvent.click(assignButton);

    const cancelButton = screen.getByTitle("Cancel");
    fireEvent.click(cancelButton);

    expect(screen.queryByPlaceholderText("Row")).not.toBeInTheDocument();
    expect(screen.queryByPlaceholderText("Col")).not.toBeInTheDocument();
    // Assign button should be back
    expect(screen.getByTitle("Assign to seat")).toBeInTheDocument();
  });

  it("calls onAssignToSeat with correct args when Go is clicked", () => {
    const onAssignToSeat = vi.fn();

    render(
      <UnassignedPanel
        {...defaultProps}
        onAssignToSeat={onAssignToSeat}
      />
    );

    // Click assign arrow
    fireEvent.click(screen.getByTitle("Assign to seat"));

    // Fill row and col
    const rowInput = screen.getByPlaceholderText("Row");
    const colInput = screen.getByPlaceholderText("Col");

    fireEvent.change(rowInput, { target: { value: "2" } });
    fireEvent.change(colInput, { target: { value: "3" } });

    // Click Go
    fireEvent.click(screen.getByText("Go"));

    // Row/col are 1-based in UI, converted to 0-based
    expect(onAssignToSeat).toHaveBeenCalledWith("student-1", 1, 2);
  });

  it("does not call onAssignToSeat with invalid row/col", () => {
    const onAssignToSeat = vi.fn();

    render(
      <UnassignedPanel
        {...defaultProps}
        maxRow={5}
        maxCol={6}
        onAssignToSeat={onAssignToSeat}
      />
    );

    fireEvent.click(screen.getByTitle("Assign to seat"));

    const rowInput = screen.getByPlaceholderText("Row");
    const colInput = screen.getByPlaceholderText("Col");

    // Row out of bounds (maxRow=5)
    fireEvent.change(rowInput, { target: { value: "10" } });
    fireEvent.change(colInput, { target: { value: "3" } });
    fireEvent.click(screen.getByText("Go"));

    expect(onAssignToSeat).not.toHaveBeenCalled();
  });

  it("does not call onAssignToSeat when row/col are empty", () => {
    const onAssignToSeat = vi.fn();

    render(
      <UnassignedPanel
        {...defaultProps}
        onAssignToSeat={onAssignToSeat}
      />
    );

    fireEvent.click(screen.getByTitle("Assign to seat"));

    // Go button should be disabled
    const goButton = screen.getByText("Go");
    fireEvent.click(goButton);

    expect(onAssignToSeat).not.toHaveBeenCalled();
  });

  it("calls onAssignToSeat on Enter key in col input", () => {
    const onAssignToSeat = vi.fn();

    render(
      <UnassignedPanel
        {...defaultProps}
        onAssignToSeat={onAssignToSeat}
      />
    );

    fireEvent.click(screen.getByTitle("Assign to seat"));

    const rowInput = screen.getByPlaceholderText("Row");
    const colInput = screen.getByPlaceholderText("Col");

    fireEvent.change(rowInput, { target: { value: "1" } });
    fireEvent.change(colInput, { target: { value: "1" } });

    // Press Enter on col input
    fireEvent.keyDown(colInput, { key: "Enter" });

    expect(onAssignToSeat).toHaveBeenCalledWith("student-1", 0, 0);
  });

  it("clears assignment form after successful assign", () => {
    const onAssignToSeat = vi.fn();

    render(
      <UnassignedPanel
        {...defaultProps}
        onAssignToSeat={onAssignToSeat}
      />
    );

    fireEvent.click(screen.getByTitle("Assign to seat"));

    const rowInput = screen.getByPlaceholderText("Row");
    const colInput = screen.getByPlaceholderText("Col");

    fireEvent.change(rowInput, { target: { value: "1" } });
    fireEvent.change(colInput, { target: { value: "1" } });
    fireEvent.click(screen.getByText("Go"));

    // After assignment, form should be hidden
    expect(screen.queryByPlaceholderText("Row")).not.toBeInTheDocument();
    expect(screen.queryByPlaceholderText("Col")).not.toBeInTheDocument();
  });

  it("renders help text at the bottom", () => {
    render(<UnassignedPanel {...defaultProps} />);

    expect(
      screen.getByText(/Drag to grid, click arrow to assign/)
    ).toBeInTheDocument();
  });

  it("renders empty list when no students", () => {
    render(<UnassignedPanel {...defaultProps} students={[]} />);

    expect(screen.getByText("Unassigned (0)")).toBeInTheDocument();
    expect(screen.queryByTitle("Assign to seat")).not.toBeInTheDocument();
  });
});
