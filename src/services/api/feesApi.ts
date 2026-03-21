/**
 * Fee Management API Service
 * Provides methods for interacting with fee-related endpoints
 */

import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'

function getAuthHeaders(): Record<string, string> {
  const token = localStorage.getItem('token')
  return token ? { Authorization: `Bearer ${token}` } : {}
}

function buildQueryString(params: object): string {
  const searchParams = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      searchParams.append(key, String(value))
    }
  }
  const queryString = searchParams.toString()
  return queryString ? `?${queryString}` : ''
}

import type {
  FeeCategory,
  FeeCategoryCreate,
  FeeCategoryUpdate,
  FeeCategoryFilters,
  FeeStructureListItem,
  FeeStructureDetail,
  FeeStructureCreate,
  FeeStructureUpdate,
  FeeStructureFilters,
  FeeDiscountListItem,
  FeeDiscount,
  FeeDiscountCreate,
  FeeDiscountUpdate,
  FeeDiscountFilters,
  StudentFeeListItem,
  StudentFeeDetail,
  StudentFeeCreate,
  StudentFeeUpdate,
  StudentFeeFilters,
  BulkAssignFeeData,
  BulkAssignFeeResult,
  FeePaymentListItem,
  FeePaymentDetail,
  FeePaymentCreate,
  FeePaymentFilters,
  CollectPaymentData,
  PaymentReceipt,
  FeeCollectionSummary,
  GradeWiseFeeReport,
  CategoryWiseFeeReport,
  DefaultersReport,
  DailyCollectionReport,
  PaginatedStudentFees,
  PaginatedPayments,
  PaginatedFeeStructures,
} from '../../types/fees.types'

const BASE_URL = `${API_BASE_URL}/fees`

class FeesService {
  // ===================
  // FEE CATEGORIES
  // ===================

  async getCategories(filters?: FeeCategoryFilters): Promise<FeeCategory[]> {
    const queryString = filters ? buildQueryString(filters) : ''
    const response = await axios.get(
      `${BASE_URL}/categories/${queryString}`,
      { headers: getAuthHeaders() }
    )
    // API returns paginated results, extract results array
    return response.data.results || response.data
  }

  async getCategory(id: string): Promise<FeeCategory> {
    const response = await axios.get(
      `${BASE_URL}/categories/${id}/`,
      { headers: getAuthHeaders() }
    )
    return response.data
  }

  async createCategory(data: FeeCategoryCreate): Promise<FeeCategory> {
    const response = await axios.post(
      `${BASE_URL}/categories/`,
      data,
      { headers: getAuthHeaders() }
    )
    return response.data
  }

  async updateCategory(id: string, data: FeeCategoryUpdate): Promise<FeeCategory> {
    const response = await axios.patch(
      `${BASE_URL}/categories/${id}/`,
      data,
      { headers: getAuthHeaders() }
    )
    return response.data
  }

  async deleteCategory(id: string): Promise<void> {
    await axios.delete(`${BASE_URL}/categories/${id}/`, {
      headers: getAuthHeaders(),
    })
  }

  // ===================
  // FEE STRUCTURES
  // ===================

  async getStructures(filters?: FeeStructureFilters): Promise<PaginatedFeeStructures> {
    const queryString = filters ? buildQueryString(filters) : ''
    const response = await axios.get(
      `${BASE_URL}/structures/${queryString}`,
      { headers: getAuthHeaders() }
    )
    return response.data
  }

  async getStructure(id: string): Promise<FeeStructureDetail> {
    const response = await axios.get(
      `${BASE_URL}/structures/${id}/`,
      { headers: getAuthHeaders() }
    )
    return response.data
  }

  async createStructure(data: FeeStructureCreate): Promise<FeeStructureListItem> {
    const response = await axios.post(
      `${BASE_URL}/structures/`,
      data,
      { headers: getAuthHeaders() }
    )
    return response.data
  }

  async updateStructure(id: string, data: FeeStructureUpdate): Promise<FeeStructureListItem> {
    const response = await axios.patch(
      `${BASE_URL}/structures/${id}/`,
      data,
      { headers: getAuthHeaders() }
    )
    return response.data
  }

  async deleteStructure(id: string): Promise<void> {
    await axios.delete(`${BASE_URL}/structures/${id}/`, {
      headers: getAuthHeaders(),
    })
  }

  async duplicateStructure(id: string, academicYearId: string): Promise<FeeStructureListItem> {
    const response = await axios.post(
      `${BASE_URL}/structures/${id}/duplicate/`,
      { academic_year: academicYearId },
      { headers: getAuthHeaders() }
    )
    return response.data
  }

  // ===================
  // FEE DISCOUNTS
  // ===================

  async getDiscounts(filters?: FeeDiscountFilters): Promise<FeeDiscountListItem[]> {
    const queryString = filters ? buildQueryString(filters) : ''
    const response = await axios.get(
      `${BASE_URL}/discounts/${queryString}`,
      { headers: getAuthHeaders() }
    )
    return response.data.results || response.data
  }

  async getDiscount(id: string): Promise<FeeDiscount> {
    const response = await axios.get(
      `${BASE_URL}/discounts/${id}/`,
      { headers: getAuthHeaders() }
    )
    return response.data
  }

  async createDiscount(data: FeeDiscountCreate): Promise<FeeDiscount> {
    const response = await axios.post(
      `${BASE_URL}/discounts/`,
      data,
      { headers: getAuthHeaders() }
    )
    return response.data
  }

  async updateDiscount(id: string, data: FeeDiscountUpdate): Promise<FeeDiscount> {
    const response = await axios.patch(
      `${BASE_URL}/discounts/${id}/`,
      data,
      { headers: getAuthHeaders() }
    )
    return response.data
  }

  async deleteDiscount(id: string): Promise<void> {
    await axios.delete(`${BASE_URL}/discounts/${id}/`, {
      headers: getAuthHeaders(),
    })
  }

  // ===================
  // STUDENT FEES
  // ===================

  async getStudentFees(filters?: StudentFeeFilters): Promise<PaginatedStudentFees> {
    const queryString = filters ? buildQueryString(filters) : ''
    const response = await axios.get(
      `${BASE_URL}/student-fees/${queryString}`,
      { headers: getAuthHeaders() }
    )
    return response.data
  }

  async getStudentFee(id: string): Promise<StudentFeeDetail> {
    const response = await axios.get(
      `${BASE_URL}/student-fees/${id}/`,
      { headers: getAuthHeaders() }
    )
    return response.data
  }

  async createStudentFee(data: StudentFeeCreate): Promise<StudentFeeListItem> {
    const response = await axios.post(
      `${BASE_URL}/student-fees/`,
      data,
      { headers: getAuthHeaders() }
    )
    return response.data
  }

  async updateStudentFee(id: string, data: StudentFeeUpdate): Promise<StudentFeeListItem> {
    const response = await axios.patch(
      `${BASE_URL}/student-fees/${id}/`,
      data,
      { headers: getAuthHeaders() }
    )
    return response.data
  }

  async deleteStudentFee(id: string): Promise<void> {
    await axios.delete(`${BASE_URL}/student-fees/${id}/`, {
      headers: getAuthHeaders(),
    })
  }

  async bulkAssignFees(data: BulkAssignFeeData): Promise<BulkAssignFeeResult> {
    const response = await axios.post(
      `${BASE_URL}/student-fees/bulk_assign/`,
      data,
      { headers: getAuthHeaders() }
    )
    return response.data
  }

  async waiveStudentFee(id: string, reason: string): Promise<StudentFeeDetail> {
    const response = await axios.post(
      `${BASE_URL}/student-fees/${id}/waive/`,
      { reason },
      { headers: getAuthHeaders() }
    )
    return response.data
  }

  async cancelStudentFee(id: string): Promise<StudentFeeDetail> {
    const response = await axios.post(
      `${BASE_URL}/student-fees/${id}/cancel/`,
      {},
      { headers: getAuthHeaders() }
    )
    return response.data
  }

  async recalculateLateFee(id: string): Promise<{ late_fee: string; final_amount: string; balance_due: string }> {
    const response = await axios.post(
      `${BASE_URL}/student-fees/${id}/recalculate_late_fee/`,
      {},
      { headers: getAuthHeaders() }
    )
    return response.data
  }

  // ===================
  // FEE PAYMENTS
  // ===================

  async getPayments(filters?: FeePaymentFilters): Promise<PaginatedPayments> {
    const queryString = filters ? buildQueryString(filters) : ''
    const response = await axios.get(
      `${BASE_URL}/payments/${queryString}`,
      { headers: getAuthHeaders() }
    )
    return response.data
  }

  async getPayment(id: string): Promise<FeePaymentDetail> {
    const response = await axios.get(
      `${BASE_URL}/payments/${id}/`,
      { headers: getAuthHeaders() }
    )
    return response.data
  }

  async createPayment(data: FeePaymentCreate): Promise<FeePaymentDetail> {
    const response = await axios.post(
      `${BASE_URL}/payments/`,
      data,
      { headers: getAuthHeaders() }
    )
    return response.data
  }

  async collectPayment(data: CollectPaymentData): Promise<FeePaymentDetail> {
    const response = await axios.post(
      `${BASE_URL}/payments/collect/`,
      data,
      { headers: getAuthHeaders() }
    )
    return response.data
  }

  async verifyPayment(id: string): Promise<FeePaymentDetail> {
    const response = await axios.post(
      `${BASE_URL}/payments/${id}/verify/`,
      {},
      { headers: getAuthHeaders() }
    )
    return response.data
  }

  async refundPayment(id: string, reason: string): Promise<FeePaymentDetail> {
    const response = await axios.post(
      `${BASE_URL}/payments/${id}/refund/`,
      { reason },
      { headers: getAuthHeaders() }
    )
    return response.data
  }

  async getPaymentReceipt(id: string): Promise<PaymentReceipt> {
    const response = await axios.get(
      `${BASE_URL}/payments/${id}/receipt/`,
      { headers: getAuthHeaders() }
    )
    return response.data
  }

  // ===================
  // REPORTS & ANALYTICS
  // ===================

  async getCollectionSummary(academicYearId?: string): Promise<FeeCollectionSummary> {
    const queryString = academicYearId ? `?academic_year=${academicYearId}` : ''
    const response = await axios.get(
      `${BASE_URL}/reports/collection_summary/${queryString}`,
      { headers: getAuthHeaders() }
    )
    return response.data
  }

  async getGradeWiseReport(academicYearId?: string): Promise<GradeWiseFeeReport[]> {
    const queryString = academicYearId ? `?academic_year=${academicYearId}` : ''
    const response = await axios.get(
      `${BASE_URL}/reports/grade_wise/${queryString}`,
      { headers: getAuthHeaders() }
    )
    return response.data
  }

  async getCategoryWiseReport(academicYearId?: string): Promise<CategoryWiseFeeReport[]> {
    const queryString = academicYearId ? `?academic_year=${academicYearId}` : ''
    const response = await axios.get(
      `${BASE_URL}/reports/category_wise/${queryString}`,
      { headers: getAuthHeaders() }
    )
    return response.data
  }

  async getDefaultersReport(params?: {
    academic_year?: string
    grade?: string
    min_days_overdue?: number
  }): Promise<DefaultersReport> {
    const queryString = params ? buildQueryString(params) : ''
    const response = await axios.get(
      `${BASE_URL}/reports/defaulters/${queryString}`,
      { headers: getAuthHeaders() }
    )
    return response.data
  }

  async getDailyCollectionReport(dateFrom?: string, dateTo?: string): Promise<DailyCollectionReport[]> {
    const params: Record<string, string> = {}
    if (dateFrom) params.date_from = dateFrom
    if (dateTo) params.date_to = dateTo
    const queryString = buildQueryString(params)
    const response = await axios.get(
      `${BASE_URL}/reports/daily_collection/${queryString}`,
      { headers: getAuthHeaders() }
    )
    return response.data
  }
}

export const feesService = new FeesService()
