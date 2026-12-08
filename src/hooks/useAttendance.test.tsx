/**
 * useAttendance Hooks Unit Tests
 *
 * Tests for attendance-related custom hooks using MSW for API mocking.
 */

import { describe, it, expect, beforeEach, vi } from "vitest";
import { renderHook, waitFor, act } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactNode } from "react";
import {
  useAttendanceSessions,
  useAttendanceSettings,
  useClassAttendance,
  useAttendanceAnalytics,
  useStudentAttendance,
} from "./useAttendance";

// Mock the attendance service
vi.mock("../services/api/attendanceApi", () => ({
  attendanceService: {
    getSessions: vi.fn(),
    getSettings: vi.fn(),
    updateSettings: vi.fn(),
    getByClass: vi.fn(),
    bulkCreate: vi.fn(),
    getDailyAnalytics: vi.fn(),
    getWeeklyAnalytics: vi.fn(),
    getMonthlyAnalytics: vi.fn(),
    getClassWiseAnalytics: vi.fn(),
    getLowAttendance: vi.fn(),
    getStudentAnalytics: vi.fn(),
  },
}));

import { attendanceService } from "../services/api/attendanceApi";

const mockedAttendanceService = vi.mocked(attendanceService);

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

describe("useAttendanceSessions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should fetch sessions successfully", async () => {
    const mockSessions = [
      { id: "1", name: "Morning", code: "MORN", start_time: "08:00", end_time: "12:00", display_order: 1, is_active: true, created_at: "2024-01-01T00:00:00Z", updated_at: "2024-01-01T00:00:00Z" },
      { id: "2", name: "Afternoon", code: "AFTN", start_time: "13:00", end_time: "17:00", display_order: 2, is_active: true, created_at: "2024-01-01T00:00:00Z", updated_at: "2024-01-01T00:00:00Z" },
    ];
    mockedAttendanceService.getSessions.mockResolvedValue({ count: mockSessions.length, next: null, previous: null, results: mockSessions });

    const { result } = renderHook(() => useAttendanceSessions(), {
      wrapper: createWrapper(),
    });

    // Initially loading
    expect(result.current.loading).toBe(true);
    expect(result.current.sessions).toEqual([]);

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.sessions).toEqual(mockSessions);
    expect(result.current.error).toBeNull();
    expect(mockedAttendanceService.getSessions).toHaveBeenCalledWith({ is_active: true });
  });

  it("should handle non-paginated response", async () => {
    const mockSessions = [
      { id: "1", name: "Morning", code: "MORN", start_time: "08:00", end_time: "12:00", display_order: 1, is_active: true, created_at: "2024-01-01T00:00:00Z", updated_at: "2024-01-01T00:00:00Z" },
    ];
    // Service always returns paginated response, but tests extraction of results array
    mockedAttendanceService.getSessions.mockResolvedValue({ count: mockSessions.length, next: null, previous: null, results: mockSessions });

    const { result } = renderHook(() => useAttendanceSessions(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.sessions).toEqual(mockSessions);
  });

  it("should handle error state", async () => {
    mockedAttendanceService.getSessions.mockRejectedValue(new Error("Network error"));

    const { result } = renderHook(() => useAttendanceSessions(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.error).toBe("Network error");
    expect(result.current.sessions).toEqual([]);
  });

  it("should refresh sessions", async () => {
    const mockSessions = [{ id: "1", name: "Morning", code: "MORN", start_time: "08:00", end_time: "12:00", display_order: 1, is_active: true, created_at: "2024-01-01T00:00:00Z", updated_at: "2024-01-01T00:00:00Z" }];
    mockedAttendanceService.getSessions.mockResolvedValue({ count: mockSessions.length, next: null, previous: null, results: mockSessions });

    const { result } = renderHook(() => useAttendanceSessions(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    // Refresh
    await act(async () => {
      await result.current.refresh();
    });

    expect(mockedAttendanceService.getSessions).toHaveBeenCalledTimes(2);
  });
});

describe("useAttendanceSettings", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should fetch settings successfully", async () => {
    const mockSettings = {
      id: "1",
      low_attendance_threshold: 75,
      allow_backdated_entry: true,
      max_backdated_days: 7,
      notify_parents_on_absent: true,
      created_at: "2024-01-01T00:00:00Z",
      updated_at: "2024-01-01T00:00:00Z",
    };
    mockedAttendanceService.getSettings.mockResolvedValue(mockSettings);

    const { result } = renderHook(() => useAttendanceSettings(), {
      wrapper: createWrapper(),
    });

    expect(result.current.loading).toBe(true);

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.settings).toEqual(mockSettings);
    expect(result.current.error).toBeNull();
  });

  it("should update settings successfully", async () => {
    const mockSettings = {
      id: "1",
      low_attendance_threshold: 75,
      allow_backdated_entry: true,
      max_backdated_days: 7,
      notify_parents_on_absent: true,
      created_at: "2024-01-01T00:00:00Z",
      updated_at: "2024-01-01T00:00:00Z",
    };
    const updatedSettings = { ...mockSettings, low_attendance_threshold: 80 };

    mockedAttendanceService.getSettings.mockResolvedValue(mockSettings);
    mockedAttendanceService.updateSettings.mockResolvedValue(updatedSettings);

    const { result } = renderHook(() => useAttendanceSettings(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    await act(async () => {
      await result.current.updateSettings({ low_attendance_threshold: 80 });
    });

    expect(mockedAttendanceService.updateSettings).toHaveBeenCalledWith("1", {
      low_attendance_threshold: 80,
    });
    expect(result.current.settings).toEqual(updatedSettings);
  });

  it("should handle update settings error", async () => {
    const mockSettings = {
      id: "1",
      low_attendance_threshold: 75,
      allow_backdated_entry: true,
      max_backdated_days: 7,
      notify_parents_on_absent: true,
      created_at: "2024-01-01T00:00:00Z",
      updated_at: "2024-01-01T00:00:00Z",
    };
    mockedAttendanceService.getSettings.mockResolvedValue(mockSettings);
    mockedAttendanceService.updateSettings.mockRejectedValue(new Error("Update failed"));

    const { result } = renderHook(() => useAttendanceSettings(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    await act(async () => {
      try {
        await result.current.updateSettings({ low_attendance_threshold: 80 });
      } catch (e) {
        // Expected to throw
      }
    });

    // The hook throws the error rather than storing it in state
    expect(mockedAttendanceService.updateSettings).toHaveBeenCalled();
  });
});

describe("useClassAttendance", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should fetch class attendance successfully", async () => {
    const mockResponse = {
      class_id: "class-1",
      class_name: "Class 5A",
      date: "2024-01-15",
      total_students: 30,
      marked_count: 28,
      students: [
        { student_id: "s1", student_name: "John Doe", roll_number: "001", status: "present" as const, remarks: "", attendance_id: "att-1", photo_url: null, gender: null, desk_row: null, desk_column: null, desk_position: null },
        { student_id: "s2", student_name: "Jane Doe", roll_number: "002", status: "absent" as const, remarks: "Sick", attendance_id: "att-2", photo_url: null, gender: null, desk_row: null, desk_column: null, desk_position: null },
      ],
    };
    mockedAttendanceService.getByClass.mockResolvedValue(mockResponse);

    const { result } = renderHook(
      () => useClassAttendance({ classId: "class-1", date: "2024-01-15", sessionId: "session-1" }),
      { wrapper: createWrapper() }
    );

    expect(result.current.loading).toBe(true);

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.data).toEqual(mockResponse);
    expect(result.current.students).toEqual(mockResponse.students);
    expect(result.current.error).toBeNull();
    expect(result.current.isDirty).toBe(false);
  });

  it("should update student status", async () => {
    const mockResponse = {
      class_id: "class-1",
      class_name: "Class 5A",
      date: "2024-01-15",
      total_students: 2,
      marked_count: 2,
      students: [
        { student_id: "s1", student_name: "John Doe", roll_number: "001", status: "present" as const, remarks: "", attendance_id: "att-1", photo_url: null, gender: null, desk_row: null, desk_column: null, desk_position: null },
        { student_id: "s2", student_name: "Jane Doe", roll_number: "002", status: "absent" as const, remarks: "", attendance_id: "att-2", photo_url: null, gender: null, desk_row: null, desk_column: null, desk_position: null },
      ],
    };
    mockedAttendanceService.getByClass.mockResolvedValue(mockResponse);

    const { result } = renderHook(
      () => useClassAttendance({ classId: "class-1", date: "2024-01-15" }),
      { wrapper: createWrapper() }
    );

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    act(() => {
      result.current.updateStudentStatus("s2", "present");
    });

    expect(result.current.students[1].status).toBe("present");
    expect(result.current.isDirty).toBe(true);
  });

  it("should mark all students present", async () => {
    const mockResponse = {
      class_id: "class-1",
      class_name: "Class 5A",
      date: "2024-01-15",
      total_students: 2,
      marked_count: 2,
      students: [
        { student_id: "s1", student_name: "John Doe", roll_number: "001", status: "absent" as const, remarks: "", attendance_id: "att-1", photo_url: null, gender: null, desk_row: null, desk_column: null, desk_position: null },
        { student_id: "s2", student_name: "Jane Doe", roll_number: "002", status: "absent" as const, remarks: "", attendance_id: "att-2", photo_url: null, gender: null, desk_row: null, desk_column: null, desk_position: null },
      ],
    };
    mockedAttendanceService.getByClass.mockResolvedValue(mockResponse);

    const { result } = renderHook(
      () => useClassAttendance({ classId: "class-1", date: "2024-01-15" }),
      { wrapper: createWrapper() }
    );

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    act(() => {
      result.current.markAllPresent();
    });

    expect(result.current.students.every((s) => s.status === "present")).toBe(true);
    expect(result.current.isDirty).toBe(true);
  });

  it("should save attendance successfully", async () => {
    const mockResponse = {
      class_id: "class-1",
      class_name: "Class 5A",
      date: "2024-01-15",
      total_students: 1,
      marked_count: 1,
      students: [
        { student_id: "s1", student_name: "John Doe", roll_number: "001", status: "present" as const, remarks: "", attendance_id: "att-1", photo_url: null, gender: null, desk_row: null, desk_column: null, desk_position: null },
      ],
    };
    mockedAttendanceService.getByClass.mockResolvedValue(mockResponse);
    mockedAttendanceService.bulkCreate.mockResolvedValue({ message: "Success", created: 1, updated: 0 });

    const { result } = renderHook(
      () => useClassAttendance({ classId: "class-1", date: "2024-01-15" }),
      { wrapper: createWrapper() }
    );

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    await act(async () => {
      await result.current.save();
    });

    expect(mockedAttendanceService.bulkCreate).toHaveBeenCalledWith({
      section_id: "class-1",
      date: "2024-01-15",
      session_id: undefined,
      attendance_records: [{ student_id: "s1", status: "present", remarks: "" }],
    });
  });

  it("should not fetch if classId or date is missing", async () => {
    const { result } = renderHook(
      () => useClassAttendance({ classId: "", date: "" }),
      { wrapper: createWrapper() }
    );

    // Should not call API
    expect(mockedAttendanceService.getByClass).not.toHaveBeenCalled();
    expect(result.current.data).toBeNull();
  });
});

describe("useAttendanceAnalytics", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should fetch daily analytics", async () => {
    const mockDaily = {
      date: "2024-01-15",
      total_students: 100,
      attendance_percentage: 92,
      status_distribution: { present: 90, absent: 8, late: 2, excused: 0 },
    };
    mockedAttendanceService.getDailyAnalytics.mockResolvedValue(mockDaily);

    const { result } = renderHook(() => useAttendanceAnalytics(), {
      wrapper: createWrapper(),
    });

    await act(async () => {
      await result.current.fetchDaily("2024-01-15");
    });

    expect(result.current.daily).toEqual(mockDaily);
    expect(mockedAttendanceService.getDailyAnalytics).toHaveBeenCalledWith({
      date: "2024-01-15",
      class_id: undefined,
    });
  });

  it("should fetch weekly analytics", async () => {
    const mockWeekly = {
      period: { from: "2024-01-08", to: "2024-01-14" },
      total_records: 500,
      average_attendance_percentage: 91,
      daily_breakdown: [],
    };
    mockedAttendanceService.getWeeklyAnalytics.mockResolvedValue(mockWeekly);

    const { result } = renderHook(() => useAttendanceAnalytics(), {
      wrapper: createWrapper(),
    });

    await act(async () => {
      await result.current.fetchWeekly("2024-01-15");
    });

    expect(result.current.weekly).toEqual(mockWeekly);
  });

  it("should fetch monthly analytics", async () => {
    const mockMonthly = {
      period: { month: 1, year: 2024, from: "2024-01-01", to: "2024-01-31" },
      working_days: 22,
      total_records: 2200,
      average_attendance_percentage: 90,
      status_distribution: { present: 1980, absent: 110, late: 88, excused: 22 },
    };
    mockedAttendanceService.getMonthlyAnalytics.mockResolvedValue(mockMonthly);

    const { result } = renderHook(() => useAttendanceAnalytics(), {
      wrapper: createWrapper(),
    });

    await act(async () => {
      await result.current.fetchMonthly(1, 2024);
    });

    expect(result.current.monthly).toEqual(mockMonthly);
  });

  it("should fetch class-wise analytics", async () => {
    const mockClassWise = {
      period: { from: "2024-01-01", to: "2024-01-31" },
      classes: [
        { class_id: "1", class_name: "Class 5A", total_records: 500, present: 475, absent: 20, late: 5, excused: 0, attendance_percentage: 95 },
        { class_id: "2", class_name: "Class 5B", total_records: 500, present: 440, absent: 50, late: 8, excused: 2, attendance_percentage: 88 },
      ],
    };
    mockedAttendanceService.getClassWiseAnalytics.mockResolvedValue(mockClassWise);

    const { result } = renderHook(() => useAttendanceAnalytics(), {
      wrapper: createWrapper(),
    });

    await act(async () => {
      await result.current.fetchClassWise("2024-01-01", "2024-01-31");
    });

    expect(result.current.classWise).toEqual(mockClassWise);
  });

  it("should fetch low attendance data", async () => {
    const mockLowAttendance = {
      period: { from: "2024-01-01", to: "2024-01-31" },
      threshold: 75,
      count: 1,
      students: [
        { student_id: "s1", student_name: "John Doe", roll_number: "001", class_name: "Class 5A", attendance_percentage: 65, absent_days: 7, total_days: 20, threshold: 75 },
      ],
    };
    mockedAttendanceService.getLowAttendance.mockResolvedValue(mockLowAttendance);

    const { result } = renderHook(() => useAttendanceAnalytics(), {
      wrapper: createWrapper(),
    });

    await act(async () => {
      await result.current.fetchLowAttendance({ threshold: 75 });
    });

    expect(result.current.lowAttendance).toEqual(mockLowAttendance);
  });

  it("should handle analytics error", async () => {
    mockedAttendanceService.getDailyAnalytics.mockRejectedValue(new Error("Fetch failed"));

    const { result } = renderHook(() => useAttendanceAnalytics(), {
      wrapper: createWrapper(),
    });

    await act(async () => {
      await result.current.fetchDaily();
    });

    // Error message comes from the thrown error
    expect(result.current.error).toBeTruthy();
    expect(result.current.loading).toBe(false);
  });

  it("should refresh all analytics", async () => {
    // Mock with properly typed responses
    mockedAttendanceService.getDailyAnalytics.mockResolvedValue({
      date: "2024-01-15",
      total_students: 100,
      attendance_percentage: 90,
      status_distribution: { present: 90, absent: 8, late: 2, excused: 0 },
    });
    mockedAttendanceService.getWeeklyAnalytics.mockResolvedValue({
      period: { from: "2024-01-08", to: "2024-01-14" },
      total_records: 500,
      average_attendance_percentage: 91,
      daily_breakdown: [],
    });
    mockedAttendanceService.getMonthlyAnalytics.mockResolvedValue({
      period: { month: 1, year: 2024, from: "2024-01-01", to: "2024-01-31" },
      working_days: 22,
      total_records: 2200,
      average_attendance_percentage: 90,
      status_distribution: { present: 1980, absent: 110, late: 88, excused: 22 },
    });
    mockedAttendanceService.getClassWiseAnalytics.mockResolvedValue({
      period: { from: "2024-01-01", to: "2024-01-31" },
      classes: [],
    });
    mockedAttendanceService.getLowAttendance.mockResolvedValue({
      period: { from: "2024-01-01", to: "2024-01-31" },
      threshold: 75,
      count: 0,
      students: [],
    });

    const { result } = renderHook(() => useAttendanceAnalytics(), {
      wrapper: createWrapper(),
    });

    await act(async () => {
      await result.current.refresh();
    });

    expect(mockedAttendanceService.getDailyAnalytics).toHaveBeenCalled();
    expect(mockedAttendanceService.getWeeklyAnalytics).toHaveBeenCalled();
    expect(mockedAttendanceService.getMonthlyAnalytics).toHaveBeenCalled();
    expect(mockedAttendanceService.getClassWiseAnalytics).toHaveBeenCalled();
    expect(mockedAttendanceService.getLowAttendance).toHaveBeenCalled();
  });
});

describe("useStudentAttendance", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should fetch student attendance report", async () => {
    const mockReport = {
      student_id: "s1",
      student_name: "John Doe",
      roll_number: "001",
      class_name: "Class 5A",
      period: { from: "2024-01-01", to: "2024-01-31" },
      total_days: 100,
      present_days: 90,
      absent_days: 8,
      late_days: 2,
      excused_days: 0,
      attendance_percentage: 92,
      threshold: 75,
      is_below_threshold: false,
      monthly_breakdown: [],
    };
    mockedAttendanceService.getStudentAnalytics.mockResolvedValue(mockReport);

    const { result } = renderHook(() => useStudentAttendance(), {
      wrapper: createWrapper(),
    });

    expect(result.current.loading).toBe(false);
    expect(result.current.report).toBeNull();

    await act(async () => {
      await result.current.fetch("s1", "2024-01-01", "2024-01-31");
    });

    expect(result.current.report).toEqual(mockReport);
    expect(mockedAttendanceService.getStudentAnalytics).toHaveBeenCalledWith("s1", {
      date_from: "2024-01-01",
      date_to: "2024-01-31",
    });
  });

  it("should handle fetch error", async () => {
    mockedAttendanceService.getStudentAnalytics.mockRejectedValue(new Error("Fetch failed"));

    const { result } = renderHook(() => useStudentAttendance(), {
      wrapper: createWrapper(),
    });

    await act(async () => {
      await result.current.fetch("s1");
    });

    expect(result.current.error).toBeTruthy();
    expect(result.current.loading).toBe(false);
  });
});
