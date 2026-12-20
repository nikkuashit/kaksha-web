/**
 * Fee Management API Service
 * Provides methods for interacting with fee-related endpoints
 */

import { schoolTodayIso } from '@/lib/locale'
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
  FeePaymentDetail,
  FeePaymentCreate,
  FeePaymentFilters,
  CollectPaymentData,
  PaymentReceipt,
  FeeCollectionSummary,
  PaginatedStudentFees,
  PaginatedPayments,
  PaginatedFeeStructures,
  FeeReminderSettings,
  FeeReminderRunResult,
  PaginatedFeeReminderLog,
} from '../../types/fees.types'
import {
  toFeeCategory,
  toFeeTypePayload,
  toStructure,
  toStructureDetail,
  toStructureFilters,
  toStructurePayload,
  toDiscount,
  toDiscountFilters,
  toDiscountPayload,
  toStudentFee,
  toStudentFeeDetail,
  toStudentFeeFilters,
  toStudentFeePayload,
  toPayment,
  toPaymentDetail,
  toPaymentFilters,
  toPaymentBody,
} from './feesMappers'

// API generate_receipt returns a flat object; the UI receipt card is nested.
function toPaymentReceipt(r: Record<string, string | number | null>): PaymentReceipt {
  const amount = String(r.amount_paid ?? '0')
  return {
    receipt_number: String(r.receipt_number ?? ''),
    payment_date: String(r.payment_date ?? ''),
    student: {
      name: String(r.student_name ?? ''),
      admission_number: String(r.admission_number ?? ''),
      grade: null,
      section: String(r.grade ?? '') || null,
    },
    fee_details: {
      name: String(r.fee_type ?? ''),
      category: String(r.fee_type ?? ''),
      period: '',
      base_amount: amount,
      discount: '0',
      late_fee: '0',
      total_amount: amount,
    },
    payment: {
      amount,
      method: String(r.payment_method ?? ''),
      transaction_id: r.transaction_id ? String(r.transaction_id) : undefined,
      previous_paid: '0',
      balance_due: String(r.balance_due ?? '0'),
    },
    status: 'completed',
  }
}

const BASE_URL = `${API_BASE_URL}/fees`

/** Map the `results` of a DRF page, keeping count/next/previous. */
function mapPage<T>(data: { results?: unknown[] }, fn: (row: any) => T) { // eslint-disable-line @typescript-eslint/no-explicit-any
  return { ...data, results: (data.results ?? []).map(fn) } as { count: number; next: string | null; previous: string | null; results: T[] }
}

class FeesService {
  private async fetchStructure(id: string) {
    const response = await axios.get(`${BASE_URL}/structures/${id}/`, { headers: getAuthHeaders() })
    return response.data
  }

  // ===================
  // FEE CATEGORIES
  // The API calls these "fee types" (/fees/fee-types/). It has no
  // display_order / is_mandatory, so those are defaulted when reading and
  // not sent when writing.
  // ===================

  async getCategories(filters?: FeeCategoryFilters): Promise<FeeCategory[]> {
    const { is_mandatory: _ignored, ...apiFilters } = filters ?? {}
    const response = await axios.get(
      `${BASE_URL}/fee-types/${buildQueryString(apiFilters)}`,
      { headers: getAuthHeaders() }
    )
    const items = response.data.results || response.data
    return (items as FeeCategory[]).map(toFeeCategory)
  }

  async getCategory(id: string): Promise<FeeCategory> {
    const response = await axios.get(`${BASE_URL}/fee-types/${id}/`, { headers: getAuthHeaders() })
    return toFeeCategory(response.data)
  }

  async createCategory(data: FeeCategoryCreate): Promise<FeeCategory> {
    const response = await axios.post(`${BASE_URL}/fee-types/`, toFeeTypePayload(data), { headers: getAuthHeaders() })
    return toFeeCategory(response.data)
  }

  async updateCategory(id: string, data: FeeCategoryUpdate): Promise<FeeCategory> {
    const response = await axios.patch(`${BASE_URL}/fee-types/${id}/`, toFeeTypePayload(data), { headers: getAuthHeaders() })
    return toFeeCategory(response.data)
  }

  async deleteCategory(id: string): Promise<void> {
    await axios.delete(`${BASE_URL}/fee-types/${id}/`, { headers: getAuthHeaders() })
  }

  // ===================
  // FEE STRUCTURES
  // ===================

  async getStructures(filters?: FeeStructureFilters): Promise<PaginatedFeeStructures> {
    const queryString = filters ? buildQueryString(toStructureFilters(filters)) : ''
    const response = await axios.get(`${BASE_URL}/structures/${queryString}`, { headers: getAuthHeaders() })
    return mapPage(response.data, toStructure)
  }

  async getStructure(id: string): Promise<FeeStructureDetail> {
    return toStructureDetail(await this.fetchStructure(id))
  }

  async createStructure(data: FeeStructureCreate): Promise<FeeStructureListItem> {
    if (!data.grade) {
      // "All grades": the API needs a grade per structure, so use its bulk action.
      const grades = await axios.get(
        `${API_BASE_URL}/academics/grades/${buildQueryString({ academic_year: data.academic_year, page_size: 200 })}`,
        { headers: getAuthHeaders() }
      )
      const gradeIds: string[] = (grades.data.results || grades.data).map((g: { id: string }) => g.id)
      if (gradeIds.length === 0) {throw new Error('This academic year has no grades yet.')}
      const payload = toStructurePayload(data)
      const response = await axios.post(
        `${BASE_URL}/structures/bulk_create/`,
        {
          fee_type: payload.fee_type,
          academic_year: payload.academic_year,
          grades: gradeIds,
          amount: payload.amount,
          due_day: payload.due_day ?? 10,
          late_fee_per_day: payload.late_fee_per_day ?? 0,
        },
        { headers: getAuthHeaders() }
      )
      return toStructure(response.data.structures?.[0] ?? {})
    }
    const response = await axios.post(`${BASE_URL}/structures/`, toStructurePayload(data), { headers: getAuthHeaders() })
    return toStructure(response.data)
  }

  async updateStructure(id: string, data: FeeStructureUpdate): Promise<FeeStructureListItem> {
    const response = await axios.patch(`${BASE_URL}/structures/${id}/`, toStructurePayload(data), { headers: getAuthHeaders() })
    return toStructure(response.data)
  }

  async deleteStructure(id: string): Promise<void> {
    await axios.delete(`${BASE_URL}/structures/${id}/`, { headers: getAuthHeaders() })
  }

  // ===================
  // FEE DISCOUNTS
  // ===================

  async getDiscounts(filters?: FeeDiscountFilters): Promise<FeeDiscountListItem[]> {
    const queryString = filters ? buildQueryString(toDiscountFilters(filters)) : ''
    const response = await axios.get(`${BASE_URL}/discounts/${queryString}`, { headers: getAuthHeaders() })
    return ((response.data.results || response.data) as Record<string, unknown>[]).map(toDiscount)
  }

  async getDiscount(id: string): Promise<FeeDiscount> {
    const response = await axios.get(`${BASE_URL}/discounts/${id}/`, { headers: getAuthHeaders() })
    return toDiscount(response.data)
  }

  async createDiscount(data: FeeDiscountCreate): Promise<FeeDiscount> {
    const response = await axios.post(`${BASE_URL}/discounts/`, toDiscountPayload(data), { headers: getAuthHeaders() })
    return toDiscount(response.data)
  }

  async updateDiscount(id: string, data: FeeDiscountUpdate): Promise<FeeDiscount> {
    const response = await axios.patch(`${BASE_URL}/discounts/${id}/`, toDiscountPayload(data), { headers: getAuthHeaders() })
    return toDiscount(response.data)
  }

  async deleteDiscount(id: string): Promise<void> {
    await axios.delete(`${BASE_URL}/discounts/${id}/`, { headers: getAuthHeaders() })
  }

  // ===================
  // STUDENT FEES
  // ===================

  async getStudentFees(filters?: StudentFeeFilters): Promise<PaginatedStudentFees> {
    const queryString = filters ? buildQueryString(toStudentFeeFilters(filters)) : ''
    const response = await axios.get(`${BASE_URL}/student-fees/${queryString}`, { headers: getAuthHeaders() })
    return mapPage(response.data, toStudentFee)
  }

  async getStudentFee(id: string): Promise<StudentFeeDetail> {
    const response = await axios.get(`${BASE_URL}/student-fees/${id}/`, { headers: getAuthHeaders() })
    return toStudentFeeDetail(response.data)
  }

  /** Apply a discount to a student fee. The API validates dates, combinability and payment lock. */
  async applyDiscount(studentFeeId: string, discountId: string): Promise<StudentFeeDetail> {
    const response = await axios.post(
      `${BASE_URL}/student-fees/${studentFeeId}/apply_discount/`,
      { discount: discountId },
      { headers: getAuthHeaders() }
    )
    return toStudentFeeDetail(response.data)
  }

  async removeDiscount(studentFeeId: string, discountId: string): Promise<StudentFeeDetail> {
    const response = await axios.post(
      `${BASE_URL}/student-fees/${studentFeeId}/remove_discount/`,
      { discount: discountId },
      { headers: getAuthHeaders() }
    )
    return toStudentFeeDetail(response.data)
  }

  async createStudentFee(data: StudentFeeCreate): Promise<StudentFeeListItem> {
    const structure = await this.fetchStructure(data.fee_structure)
    const response = await axios.post(
      `${BASE_URL}/student-fees/`,
      toStudentFeePayload(data, structure),
      { headers: getAuthHeaders() }
    )
    return toStudentFee(response.data)
  }

  async updateStudentFee(id: string, data: StudentFeeUpdate): Promise<StudentFeeListItem> {
    const response = await axios.patch(`${BASE_URL}/student-fees/${id}/`, toStudentFeePayload(data), { headers: getAuthHeaders() })
    return toStudentFee(response.data)
  }

  async deleteStudentFee(id: string): Promise<void> {
    await axios.delete(`${BASE_URL}/student-fees/${id}/`, { headers: getAuthHeaders() })
  }

  /**
   * Backed by the API's generate_fees action. It creates the fee for the
   * structure's fee type and grade for the given students; period and due
   * date come from the structure, and discount_ids are not supported.
   */
  async bulkAssignFees(data: BulkAssignFeeData): Promise<BulkAssignFeeResult> {
    const structure = await this.fetchStructure(data.fee_structure_id)
    const response = await axios.post(
      `${BASE_URL}/student-fees/generate_fees/`,
      {
        academic_year: structure.academic_year,
        grade: structure.grade,
        students: data.student_ids,
        fee_types: [structure.fee_type],
      },
      { headers: getAuthHeaders() }
    )
    const fees: { id: string }[] = response.data.fees ?? []
    return { created_count: response.data.created_count ?? fees.length, created_ids: fees.map((f) => f.id), errors: [] }
  }

  // ===================
  // FEE PAYMENTS
  // ===================

  async getPayments(filters?: FeePaymentFilters): Promise<PaginatedPayments> {
    const queryString = filters ? buildQueryString(toPaymentFilters(filters)) : ''
    const response = await axios.get(`${BASE_URL}/payments/${queryString}`, { headers: getAuthHeaders() })
    return mapPage(response.data, toPayment)
  }

  async getPayment(id: string): Promise<FeePaymentDetail> {
    const response = await axios.get(`${BASE_URL}/payments/${id}/`, { headers: getAuthHeaders() })
    return toPaymentDetail(response.data)
  }

  async createPayment(data: FeePaymentCreate): Promise<FeePaymentDetail> {
    const response = await axios.post(
      `${BASE_URL}/payments/`,
      { student_fee: data.student_fee, payment_date: data.payment_date ?? schoolTodayIso(), ...toPaymentBody(data) },
      { headers: getAuthHeaders() }
    )
    return toPaymentDetail(response.data)
  }

  async collectPayment(data: CollectPaymentData): Promise<FeePaymentDetail> {
    const response = await axios.post(
      `${BASE_URL}/student-fees/${data.student_fee_id}/collect_payment/`,
      toPaymentBody(data),
      { headers: getAuthHeaders() }
    )
    // API wraps the new payment: { payment, updated_balance }
    return toPaymentDetail(response.data.payment)
  }

  /** Receipt data for a payment (API action: generate_receipt). */
  async getPaymentReceipt(id: string): Promise<PaymentReceipt> {
    const response = await axios.get(`${BASE_URL}/payments/${id}/generate_receipt/`, { headers: getAuthHeaders() })
    return toPaymentReceipt(response.data)
  }

  // ===================
  // REPORTS & ANALYTICS
  // ===================

  /** Backed by GET /fees/reports/fee_summary/. */
  async getCollectionSummary(academicYearId?: string): Promise<FeeCollectionSummary> {
    const queryString = academicYearId ? `?academic_year=${academicYearId}` : ''
    const response = await axios.get(
      `${BASE_URL}/reports/fee_summary/${queryString}`,
      { headers: getAuthHeaders() }
    )
    const d = response.data
    const num = (v: unknown) => Number(v ?? 0)
    const paid = num(d.paid_count)
    const partial = num(d.partial_count)
    const pending = num(d.pending_count)
    const overdue = num(d.overdue_count)
    return {
      academic_year: academicYearId ?? '',
      total_fees_expected: num(d.total_fees),
      total_fees_collected: num(d.total_collected),
      total_outstanding: num(d.total_pending),
      collection_percentage: num(d.collection_rate),
      // The API counts fee rows, not distinct students.
      total_students: paid + partial + pending + overdue,
      fully_paid_count: paid,
      partial_paid_count: partial,
      pending_count: pending,
      overdue_count: overdue,
    }
  }

  // ===================
  // FEE REMINDERS
  // ===================

  async getReminderSettings(): Promise<FeeReminderSettings> {
    const response = await axios.get(`${BASE_URL}/fee-reminders/settings/`, { headers: getAuthHeaders() })
    return response.data
  }

  async updateReminderSettings(data: Partial<FeeReminderSettings>): Promise<FeeReminderSettings> {
    const response = await axios.patch(`${BASE_URL}/fee-reminders/settings/`, data, { headers: getAuthHeaders() })
    return response.data
  }

  /** dry_run=true only counts the fees that would be reminded; nothing is sent. */
  async sendReminders(options: { dryRun?: boolean; studentFees?: string[] } = {}): Promise<FeeReminderRunResult> {
    const body: Record<string, unknown> = { dry_run: Boolean(options.dryRun) }
    if (options.studentFees?.length) body.student_fees = options.studentFees
    const response = await axios.post(`${BASE_URL}/fee-reminders/send_now/`, body, { headers: getAuthHeaders() })
    return response.data
  }

  async getReminderLog(page = 1): Promise<PaginatedFeeReminderLog> {
    const response = await axios.get(`${BASE_URL}/fee-reminders/log/${buildQueryString({ page })}`, {
      headers: getAuthHeaders(),
    })
    return response.data
  }
}

export const feesService = new FeesService()
