/**
 * useFees Hooks Unit Tests
 *
 * Tests for fee-related TanStack Query hooks using MSW for API mocking.
 */

import { describe, it, expect, beforeEach, vi } from "vitest";
import { renderHook, waitFor, act } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactNode } from "react";
import {
  useFeeCategories,
  useFeeCategory,
  useCreateFeeCategory,
  useUpdateFeeCategory,
  useDeleteFeeCategory,
  useFeeStructures,
  useFeeStructure,
  useCreateFeeStructure,
  useUpdateFeeStructure,
  useDeleteFeeStructure,
  useFeeDiscounts,
  useFeeDiscount,
  useCreateFeeDiscount,
  useStudentFees,
  useStudentFee,
  useCreateStudentFee,
  useBulkAssignFees,
  useWaiveStudentFee,
  useFeePayments,
  useFeePayment,
  useCreateFeePayment,
  useCollectPayment,
  useVerifyPayment,
  useRefundPayment,
  usePaymentReceipt,
  useFeeCollectionSummary,
  useGradeWiseFeeReport,
  useCategoryWiseFeeReport,
  useDefaultersReport,
  useDailyCollectionReport,
} from "./useFees";

// Mock the fees service
vi.mock("../services/api/feesApi", () => ({
  feesService: {
    getCategories: vi.fn(),
    getCategory: vi.fn(),
    createCategory: vi.fn(),
    updateCategory: vi.fn(),
    deleteCategory: vi.fn(),
    getStructures: vi.fn(),
    getStructure: vi.fn(),
    createStructure: vi.fn(),
    updateStructure: vi.fn(),
    deleteStructure: vi.fn(),
    duplicateStructure: vi.fn(),
    getDiscounts: vi.fn(),
    getDiscount: vi.fn(),
    createDiscount: vi.fn(),
    updateDiscount: vi.fn(),
    deleteDiscount: vi.fn(),
    getStudentFees: vi.fn(),
    getStudentFee: vi.fn(),
    createStudentFee: vi.fn(),
    updateStudentFee: vi.fn(),
    deleteStudentFee: vi.fn(),
    bulkAssignFees: vi.fn(),
    waiveStudentFee: vi.fn(),
    cancelStudentFee: vi.fn(),
    recalculateLateFee: vi.fn(),
    getPayments: vi.fn(),
    getPayment: vi.fn(),
    createPayment: vi.fn(),
    collectPayment: vi.fn(),
    verifyPayment: vi.fn(),
    refundPayment: vi.fn(),
    getPaymentReceipt: vi.fn(),
    getCollectionSummary: vi.fn(),
    getGradeWiseReport: vi.fn(),
    getCategoryWiseReport: vi.fn(),
    getDefaultersReport: vi.fn(),
    getDailyCollectionReport: vi.fn(),
  },
}));

import { feesService } from "../services/api/feesApi";

const mockedFeesService = vi.mocked(feesService);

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

// ===== FEE CATEGORIES =====

describe("useFeeCategories", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should fetch fee categories successfully", async () => {
    const mockCategories = [
      { id: "1", name: "Tuition Fee", code: "TF", display_order: 1, is_mandatory: true, is_active: true },
      { id: "2", name: "Transport Fee", code: "TR", display_order: 2, is_mandatory: false, is_active: true },
    ];
    mockedFeesService.getCategories.mockResolvedValue(mockCategories);

    const { result } = renderHook(() => useFeeCategories(), {
      wrapper: createWrapper(),
    });

    expect(result.current.isLoading).toBe(true);

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.data).toEqual(mockCategories);
  });

  it("should filter fee categories", async () => {
    mockedFeesService.getCategories.mockResolvedValue([]);

    const filters = { is_active: true };
    const { result } = renderHook(() => useFeeCategories(filters), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(mockedFeesService.getCategories).toHaveBeenCalledWith(filters);
  });
});

describe("useFeeCategory", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should fetch single fee category", async () => {
    const mockCategory = { id: "1", name: "Tuition Fee", code: "TF", display_order: 1, is_mandatory: true, is_active: true };
    mockedFeesService.getCategory.mockResolvedValue(mockCategory);

    const { result } = renderHook(() => useFeeCategory("1"), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.data).toEqual(mockCategory);
  });

  it("should not fetch if id is empty", async () => {
    const { result } = renderHook(() => useFeeCategory(""), {
      wrapper: createWrapper(),
    });

    expect(result.current.isLoading).toBe(false);
    expect(mockedFeesService.getCategory).not.toHaveBeenCalled();
  });
});

describe("useCreateFeeCategory", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should create fee category successfully", async () => {
    const newCategory = { id: "3", name: "Exam Fee", code: "EF", display_order: 3, is_mandatory: false, is_active: true };
    mockedFeesService.createCategory.mockResolvedValue(newCategory);

    const { result } = renderHook(() => useCreateFeeCategory(), {
      wrapper: createWrapper(),
    });

    let createdCategory;
    await act(async () => {
      createdCategory = await result.current.mutateAsync({ name: "Exam Fee", code: "EF" });
    });

    expect(mockedFeesService.createCategory).toHaveBeenCalledWith({
      name: "Exam Fee",
      code: "EF",
    });
    expect(createdCategory).toEqual(newCategory);
  });
});

describe("useUpdateFeeCategory", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should update fee category successfully", async () => {
    const updatedCategory = { id: "1", name: "Updated Fee", code: "UF", display_order: 1, is_mandatory: true, is_active: true };
    mockedFeesService.updateCategory.mockResolvedValue(updatedCategory);

    const { result } = renderHook(() => useUpdateFeeCategory(), {
      wrapper: createWrapper(),
    });

    await act(async () => {
      await result.current.mutateAsync({ id: "1", data: { name: "Updated Fee" } });
    });

    expect(mockedFeesService.updateCategory).toHaveBeenCalledWith("1", { name: "Updated Fee" });
  });
});

describe("useDeleteFeeCategory", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should delete fee category successfully", async () => {
    mockedFeesService.deleteCategory.mockResolvedValue(undefined);

    const { result } = renderHook(() => useDeleteFeeCategory(), {
      wrapper: createWrapper(),
    });

    await act(async () => {
      await result.current.mutateAsync("1");
    });

    expect(mockedFeesService.deleteCategory).toHaveBeenCalledWith("1");
  });
});

// ===== FEE STRUCTURES =====

describe("useFeeStructures", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should fetch fee structures successfully", async () => {
    const mockStructures = {
      count: 1,
      next: null,
      previous: null,
      results: [
        {
          id: "1",
          name: "Class 5 Annual Fee",
          academic_year: "2024",
          academic_year_name: "2024-25",
          grade: "5",
          grade_name: "Grade 5",
          grade_number: 5,
          category: "cat1",
          category_name: "Tuition Fee",
          category_code: "TF",
          amount: 50000,
          frequency: "yearly" as const,
          frequency_display: "Yearly",
          due_day_of_month: 10,
          late_fee_type: "none" as const,
          late_fee_type_display: "None",
          late_fee_value: 0,
          grace_period_days: 5,
          is_refundable: false,
          is_active: true,
          student_count: 25,
        },
      ],
    };
    mockedFeesService.getStructures.mockResolvedValue(mockStructures);

    const { result } = renderHook(() => useFeeStructures(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.data).toEqual(mockStructures);
  });

  it("should filter by academic year", async () => {
    mockedFeesService.getStructures.mockResolvedValue({ count: 0, next: null, previous: null, results: [] });

    const filters = { academic_year: "2024" };
    const { result } = renderHook(() => useFeeStructures(filters), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(mockedFeesService.getStructures).toHaveBeenCalledWith(filters);
  });
});

describe("useFeeStructure", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should fetch single fee structure with details", async () => {
    const mockStructure = {
      id: "1",
      name: "Class 5 Annual Fee",
      academic_year: "2024",
      academic_year_name: "2024-25",
      grade: "5",
      grade_name: "Grade 5",
      grade_number: 5,
      category: "cat1",
      category_name: "Tuition Fee",
      category_code: "TF",
      amount: 50000,
      frequency: "yearly" as const,
      frequency_display: "Yearly",
      due_day_of_month: 10,
      late_fee_type: "none" as const,
      late_fee_type_display: "None",
      late_fee_value: 0,
      grace_period_days: 5,
      is_refundable: false,
      is_active: true,
      student_count: 25,
      description: "Annual tuition fee for Grade 5",
      category_info: { id: "cat1", name: "Tuition Fee", code: "TF", display_order: 1, is_mandatory: true, is_active: true },
      grade_info: { id: "5", number: 5, name: "Grade 5" },
      stats: {
        total_assigned: 25,
        pending: 5,
        partial: 3,
        paid: 15,
        overdue: 2,
        total_expected: 1250000,
        total_collected: 1000000,
      },
      created_at: "2024-01-01T00:00:00Z",
      updated_at: "2024-01-01T00:00:00Z",
    };
    mockedFeesService.getStructure.mockResolvedValue(mockStructure);

    const { result } = renderHook(() => useFeeStructure("1"), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.data).toEqual(mockStructure);
  });
});

describe("useCreateFeeStructure", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should create fee structure successfully", async () => {
    const newStructure = {
      id: "2",
      name: "Class 6 Annual Fee",
      academic_year: "2024",
      academic_year_name: "2024-25",
      grade: "6",
      grade_name: "Grade 6",
      grade_number: 6,
      category: "cat1",
      category_name: "Tuition Fee",
      category_code: "TF",
      amount: 55000,
      frequency: "yearly" as const,
      frequency_display: "Yearly",
      due_day_of_month: 10,
      late_fee_type: "none" as const,
      late_fee_type_display: "None",
      late_fee_value: 0,
      grace_period_days: 5,
      is_refundable: false,
      is_active: true,
      student_count: 0,
    };
    mockedFeesService.createStructure.mockResolvedValue(newStructure);

    const { result } = renderHook(() => useCreateFeeStructure(), {
      wrapper: createWrapper(),
    });

    await act(async () => {
      await result.current.mutateAsync({
        name: "Class 6 Annual Fee",
        academic_year: "2024",
        category: "cat1",
        amount: 55000,
        frequency: "yearly",
        grade: "6",
      });
    });

    expect(mockedFeesService.createStructure).toHaveBeenCalled();
  });
});

describe("useUpdateFeeStructure", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should update fee structure successfully", async () => {
    const updatedStructure = {
      id: "1",
      name: "Updated Structure",
      academic_year: "2024",
      academic_year_name: "2024-25",
      grade: "5",
      grade_name: "Grade 5",
      grade_number: 5,
      category: "cat1",
      category_name: "Tuition Fee",
      category_code: "TF",
      amount: 50000,
      frequency: "yearly" as const,
      frequency_display: "Yearly",
      due_day_of_month: 10,
      late_fee_type: "none" as const,
      late_fee_type_display: "None",
      late_fee_value: 0,
      grace_period_days: 5,
      is_refundable: false,
      is_active: true,
      student_count: 25,
    };
    mockedFeesService.updateStructure.mockResolvedValue(updatedStructure);

    const { result } = renderHook(() => useUpdateFeeStructure(), {
      wrapper: createWrapper(),
    });

    await act(async () => {
      await result.current.mutateAsync({ id: "1", data: { name: "Updated Structure" } });
    });

    expect(mockedFeesService.updateStructure).toHaveBeenCalledWith("1", { name: "Updated Structure" });
  });
});

describe("useDeleteFeeStructure", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should delete fee structure successfully", async () => {
    mockedFeesService.deleteStructure.mockResolvedValue(undefined);

    const { result } = renderHook(() => useDeleteFeeStructure(), {
      wrapper: createWrapper(),
    });

    await act(async () => {
      await result.current.mutateAsync("1");
    });

    expect(mockedFeesService.deleteStructure).toHaveBeenCalledWith("1");
  });
});

// ===== FEE DISCOUNTS =====

describe("useFeeDiscounts", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should fetch fee discounts successfully", async () => {
    const mockDiscounts = [
      {
        id: "1",
        name: "Sibling Discount",
        code: "SIB",
        discount_type: "percentage" as const,
        discount_type_display: "Percentage",
        value: 10,
        max_discount_amount: null,
        criteria: "sibling" as const,
        criteria_display: "Sibling",
        academic_year: null,
        academic_year_name: "",
        valid_from: null,
        valid_until: null,
        is_combinable: true,
        is_active: true,
        is_currently_valid: true,
        usage_count: 5,
      },
      {
        id: "2",
        name: "Staff Child",
        code: "STF",
        discount_type: "percentage" as const,
        discount_type_display: "Percentage",
        value: 50,
        max_discount_amount: null,
        criteria: "staff_child" as const,
        criteria_display: "Staff Child",
        academic_year: null,
        academic_year_name: "",
        valid_from: null,
        valid_until: null,
        is_combinable: false,
        is_active: true,
        is_currently_valid: true,
        usage_count: 3,
      },
    ];
    mockedFeesService.getDiscounts.mockResolvedValue(mockDiscounts);

    const { result } = renderHook(() => useFeeDiscounts(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.data).toEqual(mockDiscounts);
  });
});

describe("useFeeDiscount", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should fetch single discount", async () => {
    const mockDiscount = {
      id: "1",
      name: "Sibling Discount",
      code: "SIB",
      discount_type: "percentage" as const,
      discount_type_display: "Percentage",
      value: 10,
      max_discount_amount: null,
      criteria: "sibling" as const,
      criteria_display: "Sibling",
      academic_year: null,
      academic_year_name: "",
      valid_from: null,
      valid_until: null,
      is_combinable: true,
      is_active: true,
      is_currently_valid: true,
      usage_count: 5,
      applicable_categories_info: [],
      created_at: "2024-01-01T00:00:00Z",
      updated_at: "2024-01-01T00:00:00Z",
    };
    mockedFeesService.getDiscount.mockResolvedValue(mockDiscount);

    const { result } = renderHook(() => useFeeDiscount("1"), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.data).toEqual(mockDiscount);
  });
});

describe("useCreateFeeDiscount", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should create fee discount successfully", async () => {
    const newDiscount = {
      id: "3",
      name: "Merit Discount",
      code: "MERIT",
      discount_type: "percentage" as const,
      discount_type_display: "Percentage",
      value: 25,
      max_discount_amount: null,
      criteria: "merit" as const,
      criteria_display: "Merit",
      academic_year: null,
      academic_year_name: "",
      valid_from: null,
      valid_until: null,
      is_combinable: true,
      is_active: true,
      is_currently_valid: true,
      usage_count: 0,
      applicable_categories_info: [],
      created_at: "2024-01-01T00:00:00Z",
      updated_at: "2024-01-01T00:00:00Z",
    };
    mockedFeesService.createDiscount.mockResolvedValue(newDiscount);

    const { result } = renderHook(() => useCreateFeeDiscount(), {
      wrapper: createWrapper(),
    });

    await act(async () => {
      await result.current.mutateAsync({
        name: "Merit Discount",
        code: "MERIT",
        discount_type: "percentage",
        value: 25,
        criteria: "merit",
      });
    });

    expect(mockedFeesService.createDiscount).toHaveBeenCalled();
  });
});

// ===== STUDENT FEES =====

describe("useStudentFees", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should fetch student fees successfully", async () => {
    const mockStudentFees = {
      count: 1,
      next: null,
      previous: null,
      results: [
        {
          id: "1",
          student: "s1",
          student_name: "John Doe",
          student_admission_number: "ADM001",
          student_grade: 5,
          student_section: "A",
          fee_structure: "fs1",
          fee_name: "Class 5 Tuition Fee",
          category_name: "Tuition Fee",
          period_start: "2024-04-01",
          period_end: "2025-03-31",
          due_date: "2024-04-10",
          base_amount: 50000,
          discount_amount: 0,
          late_fee_amount: 0,
          final_amount: 50000,
          paid_amount: 25000,
          balance_due: 25000,
          status: "partial" as const,
          status_display: "Partial",
          is_overdue: false,
          days_overdue: 0,
        },
      ],
    };
    mockedFeesService.getStudentFees.mockResolvedValue(mockStudentFees);

    const { result } = renderHook(() => useStudentFees(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.data).toEqual(mockStudentFees);
  });

  it("should filter student fees by status", async () => {
    mockedFeesService.getStudentFees.mockResolvedValue({ count: 0, next: null, previous: null, results: [] });

    const filters = { status: "pending" as const };
    const { result } = renderHook(() => useStudentFees(filters), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(mockedFeesService.getStudentFees).toHaveBeenCalledWith(filters);
  });
});

describe("useStudentFee", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should fetch single student fee with payment history", async () => {
    const mockStudentFee = {
      id: "1",
      student: "s1",
      student_name: "John Doe",
      student_admission_number: "ADM001",
      student_grade: 5,
      student_section: "A",
      fee_structure: "fs1",
      fee_name: "Tuition Fee",
      category_name: "Tuition Fee",
      period_start: "2024-04-01",
      period_end: "2025-03-31",
      due_date: "2024-04-10",
      base_amount: 50000,
      discount_amount: 0,
      late_fee_amount: 0,
      final_amount: 50000,
      paid_amount: 25000,
      balance_due: 25000,
      status: "partial" as const,
      status_display: "Partial",
      is_overdue: false,
      days_overdue: 0,
      student_info: { id: "s1", name: "John Doe", admission_number: "ADM001", grade: 5, section: "A" },
      fee_structure_info: {
        id: "fs1",
        name: "Tuition Fee",
        academic_year: "2024",
        academic_year_name: "2024-25",
        grade: "5",
        grade_name: "Grade 5",
        grade_number: 5,
        category: "cat1",
        category_name: "Tuition Fee",
        category_code: "TF",
        amount: 50000,
        frequency: "yearly" as const,
        frequency_display: "Yearly",
        due_day_of_month: 10,
        late_fee_type: "none" as const,
        late_fee_type_display: "None",
        late_fee_value: 0,
        grace_period_days: 5,
        is_refundable: false,
        is_active: true,
        student_count: 25,
      },
      discounts_applied: [],
      discounts_applied_info: [],
      payments: [
        {
          id: "p1",
          student_fee: "1",
          student_name: "John Doe",
          fee_name: "Tuition Fee",
          amount: 25000,
          payment_date: "2024-01-15",
          payment_method: "cash" as const,
          payment_method_display: "Cash",
          receipt_number: "REC001",
          status: "completed" as const,
          status_display: "Completed",
          created_at: "2024-01-15T10:00:00Z",
          created_by_name: "Admin",
        },
      ],
      created_at: "2024-01-01T00:00:00Z",
      updated_at: "2024-01-01T00:00:00Z",
    };
    mockedFeesService.getStudentFee.mockResolvedValue(mockStudentFee);

    const { result } = renderHook(() => useStudentFee("1"), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.data).toEqual(mockStudentFee);
  });
});

describe("useCreateStudentFee", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should create student fee successfully", async () => {
    const newStudentFee = {
      id: "2",
      student: "s2",
      student_name: "Jane Doe",
      student_admission_number: "ADM002",
      student_grade: 5,
      student_section: "A",
      fee_structure: "fs1",
      fee_name: "Tuition Fee",
      category_name: "Tuition Fee",
      period_start: "2024-04-01",
      period_end: "2025-03-31",
      due_date: "2024-04-10",
      base_amount: 50000,
      discount_amount: 0,
      late_fee_amount: 0,
      final_amount: 50000,
      paid_amount: 0,
      balance_due: 50000,
      status: "pending" as const,
      status_display: "Pending",
      is_overdue: false,
      days_overdue: 0,
    };
    mockedFeesService.createStudentFee.mockResolvedValue(newStudentFee);

    const { result } = renderHook(() => useCreateStudentFee(), {
      wrapper: createWrapper(),
    });

    await act(async () => {
      await result.current.mutateAsync({
        student: "s2",
        fee_structure: "fs1",
        period_start: "2024-04-01",
        period_end: "2025-03-31",
        due_date: "2024-04-10",
      });
    });

    expect(mockedFeesService.createStudentFee).toHaveBeenCalled();
  });
});

describe("useBulkAssignFees", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should bulk assign fees successfully", async () => {
    const mockResponse = {
      created_count: 30,
      created_ids: ["sf1", "sf2", "sf3"],
      errors: [],
    };
    mockedFeesService.bulkAssignFees.mockResolvedValue(mockResponse);

    const { result } = renderHook(() => useBulkAssignFees(), {
      wrapper: createWrapper(),
    });

    await act(async () => {
      await result.current.mutateAsync({
        fee_structure_id: "fs1",
        student_ids: ["s1", "s2", "s3"],
        period_start: "2024-04-01",
        period_end: "2025-03-31",
        due_date: "2024-04-10",
      });
    });

    expect(mockedFeesService.bulkAssignFees).toHaveBeenCalled();
  });
});

describe("useWaiveStudentFee", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should waive student fee successfully", async () => {
    const waivedFee = {
      id: "1",
      student: "s1",
      student_name: "John Doe",
      student_admission_number: "ADM001",
      student_grade: 5,
      student_section: "A",
      fee_structure: "fs1",
      fee_name: "Tuition Fee",
      category_name: "Tuition Fee",
      period_start: "2024-04-01",
      period_end: "2025-03-31",
      due_date: "2024-04-10",
      base_amount: 50000,
      discount_amount: 0,
      late_fee_amount: 0,
      final_amount: 50000,
      paid_amount: 0,
      balance_due: 0,
      status: "waived" as const,
      status_display: "Waived",
      is_overdue: false,
      days_overdue: 0,
      student_info: { id: "s1", name: "John Doe", admission_number: "ADM001", grade: 5, section: "A" },
      fee_structure_info: {
        id: "fs1",
        name: "Tuition Fee",
        academic_year: "2024",
        academic_year_name: "2024-25",
        grade: "5",
        grade_name: "Grade 5",
        grade_number: 5,
        category: "cat1",
        category_name: "Tuition Fee",
        category_code: "TF",
        amount: 50000,
        frequency: "yearly" as const,
        frequency_display: "Yearly",
        due_day_of_month: 10,
        late_fee_type: "none" as const,
        late_fee_type_display: "None",
        late_fee_value: 0,
        grace_period_days: 5,
        is_refundable: false,
        is_active: true,
        student_count: 25,
      },
      discounts_applied: [],
      discounts_applied_info: [],
      payments: [],
      waiver_reason: "Financial hardship",
      created_at: "2024-01-01T00:00:00Z",
      updated_at: "2024-01-01T00:00:00Z",
    };
    mockedFeesService.waiveStudentFee.mockResolvedValue(waivedFee);

    const { result } = renderHook(() => useWaiveStudentFee(), {
      wrapper: createWrapper(),
    });

    await act(async () => {
      await result.current.mutateAsync({ id: "1", reason: "Financial hardship" });
    });

    expect(mockedFeesService.waiveStudentFee).toHaveBeenCalledWith("1", "Financial hardship");
  });
});

// ===== FEE PAYMENTS =====

describe("useFeePayments", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should fetch fee payments successfully", async () => {
    const mockPayments = {
      count: 1,
      next: null,
      previous: null,
      results: [
        {
          id: "1",
          student_fee: "sf1",
          student_name: "John Doe",
          fee_name: "Tuition Fee",
          amount: 25000,
          payment_date: "2024-01-15",
          payment_method: "cash" as const,
          payment_method_display: "Cash",
          receipt_number: "REC001",
          status: "completed" as const,
          status_display: "Completed",
          created_at: "2024-01-15T10:00:00Z",
          created_by_name: "Admin User",
        },
      ],
    };
    mockedFeesService.getPayments.mockResolvedValue(mockPayments);

    const { result } = renderHook(() => useFeePayments(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.data).toEqual(mockPayments);
  });

  it("should filter payments by date range", async () => {
    mockedFeesService.getPayments.mockResolvedValue({ count: 0, next: null, previous: null, results: [] });

    const filters = { date_from: "2024-01-01", date_to: "2024-01-31" };
    const { result } = renderHook(() => useFeePayments(filters), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(mockedFeesService.getPayments).toHaveBeenCalledWith(filters);
  });
});

describe("useFeePayment", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should fetch single payment", async () => {
    const mockPayment = {
      id: "1",
      student_fee: "sf1",
      student_name: "John Doe",
      fee_name: "Tuition Fee",
      amount: 25000,
      payment_date: "2024-01-15",
      payment_method: "cash" as const,
      payment_method_display: "Cash",
      receipt_number: "REC001",
      status: "completed" as const,
      status_display: "Completed",
      created_at: "2024-01-15T10:00:00Z",
      created_by_name: "Admin",
      student_fee_info: {
        id: "sf1",
        student: "s1",
        student_name: "John Doe",
        student_admission_number: "ADM001",
        student_grade: 5,
        student_section: "A",
        fee_structure: "fs1",
        fee_name: "Tuition Fee",
        category_name: "Tuition Fee",
        period_start: "2024-04-01",
        period_end: "2025-03-31",
        due_date: "2024-04-10",
        base_amount: 50000,
        discount_amount: 0,
        late_fee_amount: 0,
        final_amount: 50000,
        paid_amount: 25000,
        balance_due: 25000,
        status: "partial" as const,
        status_display: "Partial",
        is_overdue: false,
        days_overdue: 0,
      },
      verified_by: null,
      verified_by_info: null,
      verified_at: null,
      created_by: "admin1",
      created_by_info: { id: "admin1", name: "Admin" },
      updated_at: "2024-01-15T10:00:00Z",
    };
    mockedFeesService.getPayment.mockResolvedValue(mockPayment);

    const { result } = renderHook(() => useFeePayment("1"), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.data).toEqual(mockPayment);
  });
});

describe("useCreateFeePayment", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should create payment successfully", async () => {
    const newPayment = {
      id: "2",
      student_fee: "sf1",
      student_name: "John Doe",
      fee_name: "Tuition Fee",
      amount: 15000,
      payment_date: "2024-01-20",
      payment_method: "cash" as const,
      payment_method_display: "Cash",
      receipt_number: "REC002",
      status: "completed" as const,
      status_display: "Completed",
      created_at: "2024-01-20T10:00:00Z",
      created_by_name: "Admin",
      student_fee_info: {
        id: "sf1",
        student: "s1",
        student_name: "John Doe",
        student_admission_number: "ADM001",
        student_grade: 5,
        student_section: "A",
        fee_structure: "fs1",
        fee_name: "Tuition Fee",
        category_name: "Tuition Fee",
        period_start: "2024-04-01",
        period_end: "2025-03-31",
        due_date: "2024-04-10",
        base_amount: 50000,
        discount_amount: 0,
        late_fee_amount: 0,
        final_amount: 50000,
        paid_amount: 40000,
        balance_due: 10000,
        status: "partial" as const,
        status_display: "Partial",
        is_overdue: false,
        days_overdue: 0,
      },
      verified_by: null,
      verified_by_info: null,
      verified_at: null,
      created_by: "admin1",
      created_by_info: { id: "admin1", name: "Admin" },
      updated_at: "2024-01-20T10:00:00Z",
    };
    mockedFeesService.createPayment.mockResolvedValue(newPayment);

    const { result } = renderHook(() => useCreateFeePayment(), {
      wrapper: createWrapper(),
    });

    await act(async () => {
      await result.current.mutateAsync({
        student_fee: "sf1",
        amount: 15000,
        payment_method: "cash",
      });
    });

    expect(mockedFeesService.createPayment).toHaveBeenCalled();
  });
});

describe("useCollectPayment", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should collect payment successfully", async () => {
    const paymentResult = {
      id: "3",
      student_fee: "sf1",
      student_name: "John Doe",
      fee_name: "Tuition Fee",
      amount: 10000,
      payment_date: "2024-01-25",
      payment_method: "upi" as const,
      payment_method_display: "UPI",
      receipt_number: "REC003",
      transaction_id: "UPI123456",
      status: "completed" as const,
      status_display: "Completed",
      created_at: "2024-01-25T10:00:00Z",
      created_by_name: "Admin",
      student_fee_info: {
        id: "sf1",
        student: "s1",
        student_name: "John Doe",
        student_admission_number: "ADM001",
        student_grade: 5,
        student_section: "A",
        fee_structure: "fs1",
        fee_name: "Tuition Fee",
        category_name: "Tuition Fee",
        period_start: "2024-04-01",
        period_end: "2025-03-31",
        due_date: "2024-04-10",
        base_amount: 50000,
        discount_amount: 0,
        late_fee_amount: 0,
        final_amount: 50000,
        paid_amount: 50000,
        balance_due: 0,
        status: "paid" as const,
        status_display: "Paid",
        is_overdue: false,
        days_overdue: 0,
      },
      verified_by: null,
      verified_by_info: null,
      verified_at: null,
      created_by: "admin1",
      created_by_info: { id: "admin1", name: "Admin" },
      updated_at: "2024-01-25T10:00:00Z",
    };
    mockedFeesService.collectPayment.mockResolvedValue(paymentResult);

    const { result } = renderHook(() => useCollectPayment(), {
      wrapper: createWrapper(),
    });

    await act(async () => {
      await result.current.mutateAsync({
        student_fee_id: "sf1",
        amount: 10000,
        payment_method: "upi",
        transaction_id: "UPI123456",
      });
    });

    expect(mockedFeesService.collectPayment).toHaveBeenCalled();
  });
});

describe("useVerifyPayment", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should verify payment successfully", async () => {
    mockedFeesService.verifyPayment.mockResolvedValue({
      id: "1",
      student_fee: "sf-1",
      student_name: "John Doe",
      fee_name: "Tuition Fee - Grade 5",
      amount: 25000,
      payment_date: "2024-01-15",
      payment_method: "cash" as const,
      payment_method_display: "Cash",
      receipt_number: "REC001",
      transaction_id: "TXN001",
      status: "completed" as const,
      status_display: "Completed",
      created_at: "2024-01-15T10:00:00Z",
      created_by_name: "Admin User",
      student_fee_info: {
        id: "sf-1",
        student: "s-1",
        student_name: "John Doe",
        student_admission_number: "ADM001",
        student_grade: 5,
        student_section: "A",
        fee_structure: "fs-1",
        fee_name: "Tuition Fee - Grade 5",
        category_name: "Tuition",
        period_start: "2024-01-01",
        period_end: "2024-03-31",
        due_date: "2024-01-15",
        base_amount: 25000,
        discount_amount: 0,
        late_fee_amount: 0,
        final_amount: 25000,
        paid_amount: 25000,
        balance_due: 0,
        status: "paid" as const,
        status_display: "Paid",
        is_overdue: false,
        days_overdue: 0,
      },
      cheque_number: undefined,
      cheque_date: undefined,
      bank_name: undefined,
      verified_by: "user-1",
      verified_by_info: { id: "user-1", name: "Verifier User" },
      verified_at: "2024-01-15T12:00:00Z",
      remarks: undefined,
      refund_reason: undefined,
      created_by: "user-2",
      created_by_info: { id: "user-2", name: "Admin User" },
      updated_at: "2024-01-15T12:00:00Z",
    });

    const { result } = renderHook(() => useVerifyPayment(), {
      wrapper: createWrapper(),
    });

    await act(async () => {
      await result.current.mutateAsync("1");
    });

    expect(mockedFeesService.verifyPayment).toHaveBeenCalledWith("1");
  });
});

describe("useRefundPayment", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should refund payment successfully", async () => {
    mockedFeesService.refundPayment.mockResolvedValue({
      id: "1",
      student_fee: "sf-1",
      student_name: "John Doe",
      fee_name: "Tuition Fee - Grade 5",
      amount: 25000,
      payment_date: "2024-01-15",
      payment_method: "cash" as const,
      payment_method_display: "Cash",
      receipt_number: "REC001",
      transaction_id: "TXN001",
      status: "refunded" as const,
      status_display: "Refunded",
      created_at: "2024-01-15T10:00:00Z",
      created_by_name: "Admin User",
      student_fee_info: {
        id: "sf-1",
        student: "s-1",
        student_name: "John Doe",
        student_admission_number: "ADM001",
        student_grade: 5,
        student_section: "A",
        fee_structure: "fs-1",
        fee_name: "Tuition Fee - Grade 5",
        category_name: "Tuition",
        period_start: "2024-01-01",
        period_end: "2024-03-31",
        due_date: "2024-01-15",
        base_amount: 25000,
        discount_amount: 0,
        late_fee_amount: 0,
        final_amount: 25000,
        paid_amount: 0,
        balance_due: 25000,
        status: "pending" as const,
        status_display: "Pending",
        is_overdue: false,
        days_overdue: 0,
      },
      cheque_number: undefined,
      cheque_date: undefined,
      bank_name: undefined,
      verified_by: null,
      verified_by_info: null,
      verified_at: null,
      remarks: undefined,
      refund_reason: "Duplicate payment",
      created_by: "user-2",
      created_by_info: { id: "user-2", name: "Admin User" },
      updated_at: "2024-01-16T10:00:00Z",
    });

    const { result } = renderHook(() => useRefundPayment(), {
      wrapper: createWrapper(),
    });

    await act(async () => {
      await result.current.mutateAsync({ id: "1", reason: "Duplicate payment" });
    });

    expect(mockedFeesService.refundPayment).toHaveBeenCalledWith("1", "Duplicate payment");
  });
});

describe("usePaymentReceipt", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should fetch payment receipt successfully", async () => {
    const mockReceipt = {
      receipt_number: "REC001",
      payment_date: "2024-01-15",
      student: {
        name: "John Doe",
        admission_number: "ADM001",
        grade: 5,
        section: "A",
      },
      fee_details: {
        name: "Tuition Fee - Grade 5",
        category: "Tuition",
        period: "Jan 2024 - Mar 2024",
        base_amount: "25000.00",
        discount: "0.00",
        late_fee: "0.00",
        total_amount: "25000.00",
      },
      payment: {
        amount: "25000.00",
        method: "Cash",
        transaction_id: "TXN001",
        previous_paid: "0.00",
        balance_due: "0.00",
      },
      status: "Paid",
    };
    mockedFeesService.getPaymentReceipt.mockResolvedValue(mockReceipt);

    const { result } = renderHook(() => usePaymentReceipt("1"), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.data).toEqual(mockReceipt);
  });
});

// ===== REPORTS =====

describe("useFeeCollectionSummary", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should fetch collection summary successfully", async () => {
    const mockSummary = {
      academic_year: "2024",
      total_fees_expected: 5000000,
      total_fees_collected: 3500000,
      total_outstanding: 1500000,
      collection_percentage: 70,
      total_students: 200,
      fully_paid_count: 100,
      partial_paid_count: 50,
      pending_count: 30,
      overdue_count: 20,
    };
    mockedFeesService.getCollectionSummary.mockResolvedValue(mockSummary);

    const { result } = renderHook(() => useFeeCollectionSummary(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.data).toEqual(mockSummary);
  });

  it("should filter by academic year", async () => {
    mockedFeesService.getCollectionSummary.mockResolvedValue({
      academic_year: "2024",
      total_fees_expected: 4000000,
      total_fees_collected: 3000000,
      total_outstanding: 1000000,
      collection_percentage: 75,
      total_students: 150,
      fully_paid_count: 80,
      partial_paid_count: 40,
      pending_count: 20,
      overdue_count: 10,
    });

    const { result } = renderHook(() => useFeeCollectionSummary("2024"), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(mockedFeesService.getCollectionSummary).toHaveBeenCalledWith("2024");
  });
});

describe("useGradeWiseFeeReport", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should fetch grade-wise report successfully", async () => {
    const mockReport = [
      { grade_number: 5, grade_name: "Grade 5", total_students: 50, total_fees: 1000000, collected: 800000, outstanding: 200000, collection_percentage: 80 },
      { grade_number: 6, grade_name: "Grade 6", total_students: 55, total_fees: 1100000, collected: 900000, outstanding: 200000, collection_percentage: 81.8 },
    ];
    mockedFeesService.getGradeWiseReport.mockResolvedValue(mockReport);

    const { result } = renderHook(() => useGradeWiseFeeReport(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.data).toEqual(mockReport);
  });
});

describe("useCategoryWiseFeeReport", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should fetch category-wise report successfully", async () => {
    const mockReport = [
      { category_id: "1", category_name: "Tuition Fee", category_code: "TF", total_assigned: 200, total_fees: 3000000, collected: 2500000, outstanding: 500000, collection_percentage: 83.3 },
      { category_id: "2", category_name: "Transport Fee", category_code: "TR", total_assigned: 100, total_fees: 500000, collected: 400000, outstanding: 100000, collection_percentage: 80 },
    ];
    mockedFeesService.getCategoryWiseReport.mockResolvedValue(mockReport);

    const { result } = renderHook(() => useCategoryWiseFeeReport(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.data).toEqual(mockReport);
  });
});

describe("useDefaultersReport", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should fetch defaulters report successfully", async () => {
    const mockReport = {
      total_defaulters: 1,
      defaulters: [
        {
          id: "sf1",
          student: "s1",
          student_name: "John Doe",
          student_admission_number: "ADM001",
          student_grade: 5,
          student_section: "A",
          fee_structure: "fs1",
          fee_name: "Tuition Fee",
          category_name: "Tuition Fee",
          period_start: "2024-04-01",
          period_end: "2025-03-31",
          due_date: "2024-04-10",
          base_amount: 50000,
          discount_amount: 0,
          late_fee_amount: 0,
          final_amount: 50000,
          paid_amount: 25000,
          balance_due: 25000,
          status: "overdue" as const,
          status_display: "Overdue",
          is_overdue: true,
          days_overdue: 30,
        },
      ],
    };
    mockedFeesService.getDefaultersReport.mockResolvedValue(mockReport);

    const { result } = renderHook(() => useDefaultersReport(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.data).toEqual(mockReport);
  });

  it("should filter by grade and minimum overdue days", async () => {
    mockedFeesService.getDefaultersReport.mockResolvedValue({ total_defaulters: 0, defaulters: [] });

    const params = { grade: "5", min_days_overdue: 30 };
    const { result } = renderHook(() => useDefaultersReport(params), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(mockedFeesService.getDefaultersReport).toHaveBeenCalledWith(params);
  });
});

describe("useDailyCollectionReport", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should fetch daily collection report successfully", async () => {
    const mockReport = [
      { date: "2024-01-15", total_amount: 150000, payment_count: 12, by_method: { cash: { count: 8, amount: 100000 }, upi: { count: 4, amount: 50000 }, cheque: { count: 0, amount: 0 }, bank_transfer: { count: 0, amount: 0 }, card: { count: 0, amount: 0 }, online: { count: 0, amount: 0 } } },
      { date: "2024-01-16", total_amount: 120000, payment_count: 10, by_method: { cash: { count: 6, amount: 80000 }, upi: { count: 4, amount: 40000 }, cheque: { count: 0, amount: 0 }, bank_transfer: { count: 0, amount: 0 }, card: { count: 0, amount: 0 }, online: { count: 0, amount: 0 } } },
    ];
    mockedFeesService.getDailyCollectionReport.mockResolvedValue(mockReport);

    const { result } = renderHook(() => useDailyCollectionReport("2024-01-01", "2024-01-31"), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.data).toEqual(mockReport);
    expect(mockedFeesService.getDailyCollectionReport).toHaveBeenCalledWith("2024-01-01", "2024-01-31");
  });
});

// ===== ERROR HANDLING =====

describe("Error handling", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should handle fetch error", async () => {
    mockedFeesService.getCategories.mockRejectedValue(new Error("Network error"));

    const { result } = renderHook(() => useFeeCategories(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });

    expect(result.current.error).toBeDefined();
  });

  it("should handle mutation error", async () => {
    mockedFeesService.createCategory.mockRejectedValue(new Error("Validation error"));

    const { result } = renderHook(() => useCreateFeeCategory(), {
      wrapper: createWrapper(),
    });

    await expect(
      act(async () => {
        await result.current.mutateAsync({ name: "Test", code: "T" });
      })
    ).rejects.toThrow("Validation error");
  });

  it("should handle payment collection error", async () => {
    mockedFeesService.collectPayment.mockRejectedValue(new Error("Insufficient balance"));

    const { result } = renderHook(() => useCollectPayment(), {
      wrapper: createWrapper(),
    });

    await expect(
      act(async () => {
        await result.current.mutateAsync({
          student_fee_id: "sf1",
          amount: 100000,
          payment_method: "cash",
        });
      })
    ).rejects.toThrow("Insufficient balance");
  });
});
