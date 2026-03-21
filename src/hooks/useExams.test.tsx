/**
 * useExams Hooks Unit Tests
 *
 * Tests for exam-related TanStack Query hooks using MSW for API mocking.
 */

import { describe, it, expect, beforeEach, vi } from "vitest";
import { renderHook, waitFor, act } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactNode } from "react";
import type { ExamType } from "../types/exams.types";
import {
  useExamTypes,
  useExamType,
  useCreateExamType,
  useUpdateExamType,
  useDeleteExamType,
  useGradingScales,
  useGradingScale,
  useCreateGradingScale,
  useExams,
  useExam,
  useCreateExam,
  useUpdateExam,
  useDeleteExam,
  usePublishExam,
  useLockExam,
  useExamMarks,
  useBulkCreateMarks,
  useExamStatistics,
} from "./useExams";

// Mock the exams service
vi.mock("../services/api/examsApi", () => ({
  examsService: {
    getExamTypes: vi.fn(),
    getExamType: vi.fn(),
    createExamType: vi.fn(),
    updateExamType: vi.fn(),
    deleteExamType: vi.fn(),
    getGradingScales: vi.fn(),
    getGradingScale: vi.fn(),
    createGradingScale: vi.fn(),
    updateGradingScale: vi.fn(),
    deleteGradingScale: vi.fn(),
    addGradeRange: vi.fn(),
    getExams: vi.fn(),
    getExam: vi.fn(),
    getMyExams: vi.fn(),
    createExam: vi.fn(),
    updateExam: vi.fn(),
    deleteExam: vi.fn(),
    publishExam: vi.fn(),
    lockExam: vi.fn(),
    unlockExam: vi.fn(),
    getMarksByExam: vi.fn(),
    createStudentMark: vi.fn(),
    updateStudentMark: vi.fn(),
    bulkCreateMarks: vi.fn(),
    getExamStatistics: vi.fn(),
    getStudentReportCard: vi.fn(),
  },
}));

import { examsService } from "../services/api/examsApi";

const mockedExamsService = vi.mocked(examsService);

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

describe("useExamTypes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should fetch exam types successfully", async () => {
    const mockExamTypes = [
      { id: "1", name: "Unit Test", code: "UT", description: "", default_max_marks: 100, weightage: 20, display_order: 1, is_active: true, created_at: "2024-01-01T00:00:00Z", updated_at: "2024-01-01T00:00:00Z" },
      { id: "2", name: "Mid Term", code: "MT", description: "", default_max_marks: 100, weightage: 30, display_order: 2, is_active: true, created_at: "2024-01-01T00:00:00Z", updated_at: "2024-01-01T00:00:00Z" },
    ];
    mockedExamsService.getExamTypes.mockResolvedValue(mockExamTypes);

    const { result } = renderHook(() => useExamTypes(), {
      wrapper: createWrapper(),
    });

    expect(result.current.isLoading).toBe(true);

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.data).toEqual(mockExamTypes);
    expect(mockedExamsService.getExamTypes).toHaveBeenCalledWith(undefined);
  });

  it("should fetch exam types with filters", async () => {
    const mockExamTypes: ExamType[] = [];
    mockedExamsService.getExamTypes.mockResolvedValue(mockExamTypes);

    const filters = { is_active: true };
    const { result } = renderHook(() => useExamTypes(filters), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(mockedExamsService.getExamTypes).toHaveBeenCalledWith(filters);
  });
});

describe("useExamType", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should fetch single exam type", async () => {
    const mockExamType = { id: "1", name: "Unit Test", code: "UT", description: "", default_max_marks: 100, weightage: 20, display_order: 1, is_active: true, created_at: "2024-01-01T00:00:00Z", updated_at: "2024-01-01T00:00:00Z" };
    mockedExamsService.getExamType.mockResolvedValue(mockExamType);

    const { result } = renderHook(() => useExamType("1"), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.data).toEqual(mockExamType);
  });

  it("should not fetch if id is empty", async () => {
    const { result } = renderHook(() => useExamType(""), {
      wrapper: createWrapper(),
    });

    expect(result.current.isLoading).toBe(false);
    expect(mockedExamsService.getExamType).not.toHaveBeenCalled();
  });
});

describe("useCreateExamType", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should create exam type successfully", async () => {
    const newExamType = { id: "3", name: "Final Exam", code: "FE", description: "", default_max_marks: 100, weightage: 50, display_order: 3, is_active: true, created_at: "2024-01-01T00:00:00Z", updated_at: "2024-01-01T00:00:00Z" };
    mockedExamsService.createExamType.mockResolvedValue(newExamType);

    const { result } = renderHook(() => useCreateExamType(), {
      wrapper: createWrapper(),
    });

    await act(async () => {
      await result.current.mutateAsync({ name: "Final Exam", code: "FE", default_max_marks: 100, weightage: 50 });
    });

    expect(mockedExamsService.createExamType).toHaveBeenCalledWith({
      name: "Final Exam",
      code: "FE",
      default_max_marks: 100,
      weightage: 50,
    });
    await waitFor(() => {
      expect(result.current.data).toEqual(newExamType);
    });
  });
});

describe("useUpdateExamType", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should update exam type successfully", async () => {
    const updatedExamType = { id: "1", name: "Updated Test", code: "UT", description: "", default_max_marks: 100, weightage: 25, display_order: 1, is_active: true, created_at: "2024-01-01T00:00:00Z", updated_at: "2024-01-01T00:00:00Z" };
    mockedExamsService.updateExamType.mockResolvedValue(updatedExamType);

    const { result } = renderHook(() => useUpdateExamType(), {
      wrapper: createWrapper(),
    });

    await act(async () => {
      await result.current.mutateAsync({ id: "1", data: { name: "Updated Test", weightage: 25 } });
    });

    expect(mockedExamsService.updateExamType).toHaveBeenCalledWith("1", {
      name: "Updated Test",
      weightage: 25,
    });
  });
});

describe("useDeleteExamType", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should delete exam type successfully", async () => {
    mockedExamsService.deleteExamType.mockResolvedValue(undefined);

    const { result } = renderHook(() => useDeleteExamType(), {
      wrapper: createWrapper(),
    });

    await act(async () => {
      await result.current.mutateAsync("1");
    });

    expect(mockedExamsService.deleteExamType).toHaveBeenCalledWith("1");
  });
});

describe("useGradingScales", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should fetch grading scales successfully", async () => {
    const mockScales = [
      { id: "1", name: "Standard Scale", description: "A-F grading", is_default: true, is_active: true, ranges: [], created_at: "2024-01-01T00:00:00Z", updated_at: "2024-01-01T00:00:00Z" },
    ];
    mockedExamsService.getGradingScales.mockResolvedValue(mockScales);

    const { result } = renderHook(() => useGradingScales(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.data).toEqual(mockScales);
  });
});

describe("useGradingScale", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should fetch single grading scale", async () => {
    const mockScale = {
      id: "1",
      name: "Standard Scale",
      description: "A-F grading",
      is_default: true,
      is_active: true,
      ranges: [
        { id: "r1", grade: "A", min_percentage: 90, max_percentage: 100, grade_point: 4.0, description: "Excellent" },
        { id: "r2", grade: "B", min_percentage: 80, max_percentage: 89, grade_point: 3.0, description: "Good" },
      ],
      created_at: "2024-01-01T00:00:00Z",
      updated_at: "2024-01-01T00:00:00Z",
    };
    mockedExamsService.getGradingScale.mockResolvedValue(mockScale);

    const { result } = renderHook(() => useGradingScale("1"), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.data).toEqual(mockScale);
  });
});

describe("useCreateGradingScale", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should create grading scale successfully", async () => {
    const newScale = { id: "2", name: "Custom Scale", description: "Custom grading", is_default: false, is_active: true, ranges: [], created_at: "2024-01-01T00:00:00Z", updated_at: "2024-01-01T00:00:00Z" };
    mockedExamsService.createGradingScale.mockResolvedValue(newScale);

    const { result } = renderHook(() => useCreateGradingScale(), {
      wrapper: createWrapper(),
    });

    await act(async () => {
      await result.current.mutateAsync({ name: "Custom Scale", description: "Custom grading" });
    });

    expect(mockedExamsService.createGradingScale).toHaveBeenCalledWith({
      name: "Custom Scale",
      description: "Custom grading",
    });
  });
});

describe("useExams", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should fetch exams successfully", async () => {
    const mockExams = {
      count: 1,
      next: null,
      previous: null,
      results: [
        {
          id: "1",
          name: "Unit Test 1",
          exam_type: "1",
          exam_type_name: "Unit Test",
          academic_year: "ay-1",
          academic_year_name: "2024-25",
          class_assigned: "c1",
          class_name: "Class 5",
          subject: "s1",
          subject_name: "Math",
          exam_date: "2024-01-15",
          max_marks: 100,
          passing_marks: 33,
          is_published: false,
          is_locked: false,
          is_active: true,
          marks_entered_count: 0,
          total_students: 30,
          created_at: "2024-01-01T00:00:00Z",
          updated_at: "2024-01-01T00:00:00Z",
        },
      ],
    };
    mockedExamsService.getExams.mockResolvedValue(mockExams);

    const { result } = renderHook(() => useExams(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.data).toEqual(mockExams);
  });

  it("should filter exams by status", async () => {
    mockedExamsService.getExams.mockResolvedValue({ count: 0, next: null, previous: null, results: [] });

    const filters = { is_published: true };
    const { result } = renderHook(() => useExams(filters), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(mockedExamsService.getExams).toHaveBeenCalledWith(filters);
  });
});

describe("useExam", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should fetch single exam with details", async () => {
    const mockExam = {
      id: "1",
      name: "Unit Test 1",
      exam_type: "1",
      exam_type_name: "Unit Test",
      academic_year: "ay-1",
      academic_year_name: "2024-25",
      class_assigned: "c1",
      class_name: "Class 5",
      subject: "s1",
      subject_name: "Math",
      exam_date: "2024-01-15",
      max_marks: 100,
      passing_marks: 33,
      is_published: true,
      is_locked: false,
      is_active: true,
      marks_entered_count: 25,
      total_students: 30,
      marks: [],
      created_at: "2024-01-01T00:00:00Z",
      updated_at: "2024-01-01T00:00:00Z",
    };
    mockedExamsService.getExam.mockResolvedValue(mockExam);

    const { result } = renderHook(() => useExam("1"), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.data).toEqual(mockExam);
  });
});

describe("useCreateExam", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should create exam successfully", async () => {
    const newExam = {
      id: "2",
      name: "Mid Term Math",
      exam_type: "2",
      exam_type_name: "Mid Term",
      academic_year: "ay-1",
      academic_year_name: "2024-25",
      class_assigned: "c1",
      class_name: "Class 5",
      subject: "s1",
      subject_name: "Math",
      exam_date: "2024-02-15",
      max_marks: 100,
      passing_marks: 33,
      is_published: false,
      is_locked: false,
      is_active: true,
      marks_entered_count: 0,
      total_students: 30,
      created_at: "2024-01-01T00:00:00Z",
      updated_at: "2024-01-01T00:00:00Z",
    };
    mockedExamsService.createExam.mockResolvedValue(newExam);

    const { result } = renderHook(() => useCreateExam(), {
      wrapper: createWrapper(),
    });

    let createdExam;
    await act(async () => {
      createdExam = await result.current.mutateAsync({
        name: "Mid Term Math",
        exam_type: "2",
        academic_year: "ay-1",
        class_assigned: "c1",
        subject: "s1",
        exam_date: "2024-02-15",
        max_marks: 100,
        passing_marks: 33,
      });
    });

    expect(mockedExamsService.createExam).toHaveBeenCalled();
    expect(createdExam).toEqual(newExam);
  });
});

describe("useUpdateExam", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should update exam successfully", async () => {
    const updatedExam = {
      id: "1",
      name: "Updated Exam",
      exam_type: "1",
      exam_type_name: "Unit Test",
      academic_year: "ay-1",
      academic_year_name: "2024-25",
      class_assigned: "c1",
      class_name: "Class 5",
      subject: "s1",
      subject_name: "Math",
      exam_date: "2024-01-15",
      max_marks: 150,
      passing_marks: 33,
      is_published: false,
      is_locked: false,
      is_active: true,
      marks_entered_count: 0,
      total_students: 30,
      created_at: "2024-01-01T00:00:00Z",
      updated_at: "2024-01-01T00:00:00Z",
    };
    mockedExamsService.updateExam.mockResolvedValue(updatedExam);

    const { result } = renderHook(() => useUpdateExam(), {
      wrapper: createWrapper(),
    });

    await act(async () => {
      await result.current.mutateAsync({ id: "1", data: { name: "Updated Exam", max_marks: 150 } });
    });

    expect(mockedExamsService.updateExam).toHaveBeenCalledWith("1", {
      name: "Updated Exam",
      max_marks: 150,
    });
  });
});

describe("useDeleteExam", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should delete exam successfully", async () => {
    mockedExamsService.deleteExam.mockResolvedValue(undefined);

    const { result } = renderHook(() => useDeleteExam(), {
      wrapper: createWrapper(),
    });

    await act(async () => {
      await result.current.mutateAsync("1");
    });

    expect(mockedExamsService.deleteExam).toHaveBeenCalledWith("1");
  });
});

describe("usePublishExam", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should publish exam successfully", async () => {
    mockedExamsService.publishExam.mockResolvedValue({
      id: "1",
      name: "Unit Test 1",
      exam_type: "1",
      exam_type_name: "Unit Test",
      academic_year: "ay-1",
      academic_year_name: "2024-25",
      class_assigned: "c1",
      class_name: "Class 5",
      subject: "s1",
      subject_name: "Math",
      exam_date: "2024-01-15",
      max_marks: 100,
      passing_marks: 33,
      is_published: true,
      is_locked: false,
      is_active: true,
      marks_entered_count: 25,
      total_students: 30,
      created_at: "2024-01-01T00:00:00Z",
      updated_at: "2024-01-01T00:00:00Z",
    });

    const { result } = renderHook(() => usePublishExam(), {
      wrapper: createWrapper(),
    });

    await act(async () => {
      await result.current.mutateAsync("1");
    });

    expect(mockedExamsService.publishExam).toHaveBeenCalledWith("1");
  });
});

describe("useLockExam", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should lock exam successfully", async () => {
    mockedExamsService.lockExam.mockResolvedValue({
      id: "1",
      name: "Unit Test 1",
      exam_type: "1",
      exam_type_name: "Unit Test",
      academic_year: "ay-1",
      academic_year_name: "2024-25",
      class_assigned: "c1",
      class_name: "Class 5",
      subject: "s1",
      subject_name: "Math",
      exam_date: "2024-01-15",
      max_marks: 100,
      passing_marks: 33,
      is_published: true,
      is_locked: true,
      is_active: true,
      marks_entered_count: 30,
      total_students: 30,
      created_at: "2024-01-01T00:00:00Z",
      updated_at: "2024-01-01T00:00:00Z",
    });

    const { result } = renderHook(() => useLockExam(), {
      wrapper: createWrapper(),
    });

    await act(async () => {
      await result.current.mutateAsync("1");
    });

    expect(mockedExamsService.lockExam).toHaveBeenCalledWith("1");
  });
});

describe("useExamMarks", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should fetch exam marks successfully", async () => {
    const mockMarks = [
      { student_id: "s1", student_name: "John Doe", roll_number: "001", marks_obtained: 85, is_absent: false, percentage: 85, grade: "A", remarks: "", mark_id: "m1" },
      { student_id: "s2", student_name: "Jane Doe", roll_number: "002", marks_obtained: 72, is_absent: false, percentage: 72, grade: "B", remarks: "", mark_id: "m2" },
    ];
    mockedExamsService.getMarksByExam.mockResolvedValue(mockMarks);

    const { result } = renderHook(() => useExamMarks("exam-1"), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.data).toEqual(mockMarks);
    expect(mockedExamsService.getMarksByExam).toHaveBeenCalledWith("exam-1");
  });

  it("should not fetch if examId is empty", async () => {
    const { result } = renderHook(() => useExamMarks(""), {
      wrapper: createWrapper(),
    });

    expect(result.current.isLoading).toBe(false);
    expect(mockedExamsService.getMarksByExam).not.toHaveBeenCalled();
  });
});

describe("useBulkCreateMarks", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should bulk create marks successfully", async () => {
    const mockResponse = { created: 30, updated: 0 };
    mockedExamsService.bulkCreateMarks.mockResolvedValue(mockResponse);

    const { result } = renderHook(() => useBulkCreateMarks(), {
      wrapper: createWrapper(),
    });

    const marks = [
      { student_id: "s1", marks_obtained: 85 },
      { student_id: "s2", marks_obtained: 72 },
    ];

    await act(async () => {
      await result.current.mutateAsync({ examId: "exam-1", marks });
    });

    expect(mockedExamsService.bulkCreateMarks).toHaveBeenCalledWith("exam-1", marks);
  });
});

describe("useExamStatistics", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should fetch exam statistics successfully", async () => {
    const mockStats = {
      total_students: 30,
      marks_entered: 28,
      pending_marks: 2,
      average_marks: 72.5,
      highest_marks: 98,
      lowest_marks: 35,
      pass_count: 25,
      fail_count: 3,
      pass_percentage: 89.3,
    };
    mockedExamsService.getExamStatistics.mockResolvedValue(mockStats);

    const { result } = renderHook(() => useExamStatistics("exam-1"), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.data).toEqual(mockStats);
    expect(mockedExamsService.getExamStatistics).toHaveBeenCalledWith("exam-1");
  });

  it("should not fetch if examId is empty", async () => {
    const { result } = renderHook(() => useExamStatistics(""), {
      wrapper: createWrapper(),
    });

    expect(result.current.isLoading).toBe(false);
    expect(mockedExamsService.getExamStatistics).not.toHaveBeenCalled();
  });
});

describe("Error handling", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should handle fetch error", async () => {
    mockedExamsService.getExams.mockRejectedValue(new Error("Network error"));

    const { result } = renderHook(() => useExams(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });

    expect(result.current.error).toBeDefined();
  });

  it("should handle mutation error", async () => {
    mockedExamsService.createExam.mockRejectedValue(new Error("Validation error"));

    const { result } = renderHook(() => useCreateExam(), {
      wrapper: createWrapper(),
    });

    await expect(
      act(async () => {
        await result.current.mutateAsync({
          name: "Test",
          exam_type: "1",
          academic_year: "ay-1",
          class_assigned: "c1",
          subject: "s1",
          exam_date: "2024-01-01",
          max_marks: 100,
          passing_marks: 33,
        });
      })
    ).rejects.toThrow("Validation error");
  });
});
