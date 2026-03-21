/**
 * Fee Management Hooks
 * React Query hooks for fee-related data fetching and mutations
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { feesService } from '../services/api/feesApi'
import type {
  FeeCategoryCreate,
  FeeCategoryUpdate,
  FeeCategoryFilters,
  FeeStructureCreate,
  FeeStructureUpdate,
  FeeStructureFilters,
  FeeDiscountCreate,
  FeeDiscountUpdate,
  FeeDiscountFilters,
  StudentFeeCreate,
  StudentFeeUpdate,
  StudentFeeFilters,
  BulkAssignFeeData,
  FeePaymentCreate,
  FeePaymentFilters,
  CollectPaymentData,
} from '../types/fees.types'

// ===================
// FEE CATEGORIES
// ===================

export function useFeeCategories(filters?: FeeCategoryFilters) {
  return useQuery({
    queryKey: ['feeCategories', filters],
    queryFn: () => feesService.getCategories(filters),
    staleTime: 5 * 60 * 1000, // 5 minutes
  })
}

export function useFeeCategory(id: string) {
  return useQuery({
    queryKey: ['feeCategory', id],
    queryFn: () => feesService.getCategory(id),
    enabled: !!id,
  })
}

export function useCreateFeeCategory() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: FeeCategoryCreate) => feesService.createCategory(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['feeCategories'] })
    },
  })
}

export function useUpdateFeeCategory() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: FeeCategoryUpdate }) =>
      feesService.updateCategory(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['feeCategories'] })
      queryClient.invalidateQueries({ queryKey: ['feeCategory', variables.id] })
    },
  })
}

export function useDeleteFeeCategory() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => feesService.deleteCategory(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['feeCategories'] })
    },
  })
}

// ===================
// FEE STRUCTURES
// ===================

export function useFeeStructures(filters?: FeeStructureFilters) {
  return useQuery({
    queryKey: ['feeStructures', filters],
    queryFn: () => feesService.getStructures(filters),
    staleTime: 3 * 60 * 1000, // 3 minutes
  })
}

export function useFeeStructure(id: string) {
  return useQuery({
    queryKey: ['feeStructure', id],
    queryFn: () => feesService.getStructure(id),
    enabled: !!id,
  })
}

export function useCreateFeeStructure() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: FeeStructureCreate) => feesService.createStructure(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['feeStructures'] })
    },
  })
}

export function useUpdateFeeStructure() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: FeeStructureUpdate }) =>
      feesService.updateStructure(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['feeStructures'] })
      queryClient.invalidateQueries({ queryKey: ['feeStructure', variables.id] })
    },
  })
}

export function useDeleteFeeStructure() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => feesService.deleteStructure(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['feeStructures'] })
    },
  })
}

export function useDuplicateFeeStructure() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, academicYearId }: { id: string; academicYearId: string }) =>
      feesService.duplicateStructure(id, academicYearId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['feeStructures'] })
    },
  })
}

// ===================
// FEE DISCOUNTS
// ===================

export function useFeeDiscounts(filters?: FeeDiscountFilters) {
  return useQuery({
    queryKey: ['feeDiscounts', filters],
    queryFn: () => feesService.getDiscounts(filters),
    staleTime: 5 * 60 * 1000, // 5 minutes
  })
}

export function useFeeDiscount(id: string) {
  return useQuery({
    queryKey: ['feeDiscount', id],
    queryFn: () => feesService.getDiscount(id),
    enabled: !!id,
  })
}

export function useCreateFeeDiscount() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: FeeDiscountCreate) => feesService.createDiscount(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['feeDiscounts'] })
    },
  })
}

export function useUpdateFeeDiscount() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: FeeDiscountUpdate }) =>
      feesService.updateDiscount(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['feeDiscounts'] })
      queryClient.invalidateQueries({ queryKey: ['feeDiscount', variables.id] })
    },
  })
}

export function useDeleteFeeDiscount() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => feesService.deleteDiscount(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['feeDiscounts'] })
    },
  })
}

// ===================
// STUDENT FEES
// ===================

export function useStudentFees(filters?: StudentFeeFilters) {
  return useQuery({
    queryKey: ['studentFees', filters],
    queryFn: () => feesService.getStudentFees(filters),
    staleTime: 2 * 60 * 1000, // 2 minutes
  })
}

export function useStudentFee(id: string) {
  return useQuery({
    queryKey: ['studentFee', id],
    queryFn: () => feesService.getStudentFee(id),
    enabled: !!id,
  })
}

export function useCreateStudentFee() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: StudentFeeCreate) => feesService.createStudentFee(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['studentFees'] })
      queryClient.invalidateQueries({ queryKey: ['feeCollectionSummary'] })
    },
  })
}

export function useUpdateStudentFee() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: StudentFeeUpdate }) =>
      feesService.updateStudentFee(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['studentFees'] })
      queryClient.invalidateQueries({ queryKey: ['studentFee', variables.id] })
      queryClient.invalidateQueries({ queryKey: ['feeCollectionSummary'] })
    },
  })
}

export function useDeleteStudentFee() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => feesService.deleteStudentFee(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['studentFees'] })
      queryClient.invalidateQueries({ queryKey: ['feeCollectionSummary'] })
    },
  })
}

export function useBulkAssignFees() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: BulkAssignFeeData) => feesService.bulkAssignFees(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['studentFees'] })
      queryClient.invalidateQueries({ queryKey: ['feeStructures'] })
      queryClient.invalidateQueries({ queryKey: ['feeCollectionSummary'] })
    },
  })
}

export function useWaiveStudentFee() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      feesService.waiveStudentFee(id, reason),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['studentFees'] })
      queryClient.invalidateQueries({ queryKey: ['studentFee', variables.id] })
      queryClient.invalidateQueries({ queryKey: ['feeCollectionSummary'] })
    },
  })
}

export function useCancelStudentFee() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => feesService.cancelStudentFee(id),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ['studentFees'] })
      queryClient.invalidateQueries({ queryKey: ['studentFee', id] })
      queryClient.invalidateQueries({ queryKey: ['feeCollectionSummary'] })
    },
  })
}

export function useRecalculateLateFee() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => feesService.recalculateLateFee(id),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ['studentFee', id] })
    },
  })
}

// ===================
// FEE PAYMENTS
// ===================

export function useFeePayments(filters?: FeePaymentFilters) {
  return useQuery({
    queryKey: ['feePayments', filters],
    queryFn: () => feesService.getPayments(filters),
    staleTime: 1 * 60 * 1000, // 1 minute
  })
}

export function useFeePayment(id: string) {
  return useQuery({
    queryKey: ['feePayment', id],
    queryFn: () => feesService.getPayment(id),
    enabled: !!id,
  })
}

export function useCreateFeePayment() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: FeePaymentCreate) => feesService.createPayment(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['feePayments'] })
      queryClient.invalidateQueries({ queryKey: ['studentFees'] })
      queryClient.invalidateQueries({ queryKey: ['feeCollectionSummary'] })
      queryClient.invalidateQueries({ queryKey: ['dailyCollection'] })
    },
  })
}

export function useCollectPayment() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: CollectPaymentData) => feesService.collectPayment(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['feePayments'] })
      queryClient.invalidateQueries({ queryKey: ['studentFees'] })
      queryClient.invalidateQueries({ queryKey: ['feeCollectionSummary'] })
      queryClient.invalidateQueries({ queryKey: ['dailyCollection'] })
    },
  })
}

export function useVerifyPayment() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => feesService.verifyPayment(id),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ['feePayments'] })
      queryClient.invalidateQueries({ queryKey: ['feePayment', id] })
    },
  })
}

export function useRefundPayment() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      feesService.refundPayment(id, reason),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['feePayments'] })
      queryClient.invalidateQueries({ queryKey: ['feePayment', variables.id] })
      queryClient.invalidateQueries({ queryKey: ['studentFees'] })
      queryClient.invalidateQueries({ queryKey: ['feeCollectionSummary'] })
    },
  })
}

export function usePaymentReceipt(id: string) {
  return useQuery({
    queryKey: ['paymentReceipt', id],
    queryFn: () => feesService.getPaymentReceipt(id),
    enabled: !!id,
  })
}

// ===================
// REPORTS & ANALYTICS
// ===================

export function useFeeCollectionSummary(academicYearId?: string) {
  return useQuery({
    queryKey: ['feeCollectionSummary', academicYearId],
    queryFn: () => feesService.getCollectionSummary(academicYearId),
    staleTime: 2 * 60 * 1000, // 2 minutes
  })
}

export function useGradeWiseFeeReport(academicYearId?: string) {
  return useQuery({
    queryKey: ['gradeWiseFeeReport', academicYearId],
    queryFn: () => feesService.getGradeWiseReport(academicYearId),
    staleTime: 5 * 60 * 1000, // 5 minutes
  })
}

export function useCategoryWiseFeeReport(academicYearId?: string) {
  return useQuery({
    queryKey: ['categoryWiseFeeReport', academicYearId],
    queryFn: () => feesService.getCategoryWiseReport(academicYearId),
    staleTime: 5 * 60 * 1000, // 5 minutes
  })
}

export function useDefaultersReport(params?: {
  academic_year?: string
  grade?: string
  min_days_overdue?: number
}) {
  return useQuery({
    queryKey: ['defaultersReport', params],
    queryFn: () => feesService.getDefaultersReport(params),
    staleTime: 5 * 60 * 1000, // 5 minutes
  })
}

export function useDailyCollectionReport(dateFrom?: string, dateTo?: string) {
  return useQuery({
    queryKey: ['dailyCollection', dateFrom, dateTo],
    queryFn: () => feesService.getDailyCollectionReport(dateFrom, dateTo),
    staleTime: 1 * 60 * 1000, // 1 minute
  })
}
