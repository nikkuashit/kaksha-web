/**
 * useSubjectTeachers Hooks Unit Tests
 *
 * Tests for subject-teacher assignment TanStack Query hooks.
 */

import { describe, it, expect, beforeEach, vi } from "vitest";
import { renderHook, waitFor, act } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactNode } from "react";
import {
  useSubjectTeachers,
  useSubjectTeacher,
  useCreateSubjectTeacher,
  useUpdateSubjectTeacher,
  useDeleteSubjectTeacher,
} from "./useSubjectTeachers";

// Mock the academics service
vi.mock("../services/api/academicsApi", () => ({
  academicsService: {
    getSubjectTeachers: vi.fn(),
    getSubjectTeacher: vi.fn(),
    createSubjectTeacher: vi.fn(),
    updateSubjectTeacher: vi.fn(),
    deleteSubjectTeacher: vi.fn(),
  },
}));

import { academicsService } from "../services/api/academicsApi";

const mockedService = vi.mocked(academicsService);

// Test wrapper with QueryClient
function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false },
    },
  });
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
  };
}

const mockSubjectTeacher = {
  id: "st-1",
  section: "section-1",
  subject: "subject-1",
  teacher: "teacher-1",
  academic_year: "ay-2025-26",
  academic_year_name: "2025-26",
  periods_per_week: 6,
  is_active: true,
  section_info: { id: "section-1", name: "A", full_name: "Class 5 - A", grade_number: 5 },
  subject_info: { id: "subject-1", name: "Mathematics", code: "MATH" },
  teacher_info: { id: "teacher-1", full_name: "Mrs. Sharma", email: "sharma@school.com" },
};

const mockPaginatedResponse = {
  count: 1,
  next: null,
  previous: null,
  results: [mockSubjectTeacher],
};

describe("useSubjectTeachers hooks", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("useSubjectTeachers", () => {
    it("should fetch subject-teacher assignments", async () => {
      mockedService.getSubjectTeachers.mockResolvedValue(mockPaginatedResponse as never);

      const { result } = renderHook(() => useSubjectTeachers(), {
        wrapper: createWrapper(),
      });

      expect(result.current.isLoading).toBe(true);

      await waitFor(() => {
        expect(result.current.isSuccess).toBe(true);
      });

      expect(result.current.data).toEqual(mockPaginatedResponse);
      expect(mockedService.getSubjectTeachers).toHaveBeenCalledWith(undefined);
    });

    it("should pass filters to the service", async () => {
      mockedService.getSubjectTeachers.mockResolvedValue(mockPaginatedResponse as never);
      const filters = { section: "section-1", academic_year: "ay-2025-26" };

      const { result } = renderHook(() => useSubjectTeachers(filters), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(result.current.isSuccess).toBe(true);
      });

      expect(mockedService.getSubjectTeachers).toHaveBeenCalledWith(filters);
    });

    it("should handle error", async () => {
      mockedService.getSubjectTeachers.mockRejectedValue(new Error("Network error"));

      const { result } = renderHook(() => useSubjectTeachers(), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(result.current.isError).toBe(true);
      });

      expect(result.current.error).toBeInstanceOf(Error);
    });
  });

  describe("useSubjectTeacher", () => {
    it("should fetch a single subject-teacher assignment", async () => {
      mockedService.getSubjectTeacher.mockResolvedValue(mockSubjectTeacher as never);

      const { result } = renderHook(() => useSubjectTeacher("st-1"), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(result.current.isSuccess).toBe(true);
      });

      expect(result.current.data).toEqual(mockSubjectTeacher);
      expect(mockedService.getSubjectTeacher).toHaveBeenCalledWith("st-1");
    });

    it("should not fetch when id is empty", () => {
      const { result } = renderHook(() => useSubjectTeacher(""), {
        wrapper: createWrapper(),
      });

      expect(result.current.fetchStatus).toBe("idle");
      expect(mockedService.getSubjectTeacher).not.toHaveBeenCalled();
    });
  });

  describe("useCreateSubjectTeacher", () => {
    it("should create a subject-teacher assignment", async () => {
      const newAssignment = {
        section: "section-1",
        subject: "subject-3",
        teacher: "teacher-3",
        academic_year: "ay-2025-26",
        periods_per_week: 5,
      };
      const createdAssignment = { ...mockSubjectTeacher, id: "new-st-id", ...newAssignment };
      mockedService.createSubjectTeacher.mockResolvedValue(createdAssignment as never);

      const { result } = renderHook(() => useCreateSubjectTeacher(), {
        wrapper: createWrapper(),
      });

      let createdResult;
      await act(async () => {
        createdResult = await result.current.mutateAsync(newAssignment);
      });

      expect(mockedService.createSubjectTeacher).toHaveBeenCalledWith(newAssignment);
      expect(createdResult).toEqual(createdAssignment);
    });

    it("should handle creation error", async () => {
      mockedService.createSubjectTeacher.mockRejectedValue(new Error("Already exists"));

      const { result } = renderHook(() => useCreateSubjectTeacher(), {
        wrapper: createWrapper(),
      });

      await act(async () => {
        try {
          await result.current.mutateAsync({
            section: "section-1",
            subject: "subject-1",
            teacher: "teacher-1",
            academic_year: "ay-2025-26",
          });
        } catch {
          // Expected
        }
      });

      await waitFor(() => {
        expect(result.current.isError).toBe(true);
      });
    });
  });

  describe("useUpdateSubjectTeacher", () => {
    it("should update a subject-teacher assignment", async () => {
      const updated = { ...mockSubjectTeacher, periods_per_week: 7 };
      mockedService.updateSubjectTeacher.mockResolvedValue(updated as never);

      const { result } = renderHook(() => useUpdateSubjectTeacher(), {
        wrapper: createWrapper(),
      });

      let updatedResult;
      await act(async () => {
        updatedResult = await result.current.mutateAsync({
          id: "st-1",
          data: { periods_per_week: 7 },
        });
      });

      expect(mockedService.updateSubjectTeacher).toHaveBeenCalledWith("st-1", {
        periods_per_week: 7,
      });
      expect(updatedResult).toEqual(updated);
    });
  });

  describe("useDeleteSubjectTeacher", () => {
    it("should delete a subject-teacher assignment", async () => {
      mockedService.deleteSubjectTeacher.mockResolvedValue(undefined as never);

      const { result } = renderHook(() => useDeleteSubjectTeacher(), {
        wrapper: createWrapper(),
      });

      await act(async () => {
        await result.current.mutateAsync("st-1");
      });

      expect(mockedService.deleteSubjectTeacher).toHaveBeenCalledWith("st-1");
    });
  });
});
