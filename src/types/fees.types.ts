/**
 * Fee Management Types
 * TypeScript interfaces for fee categories, structures, discounts, payments, and reports
 */

// ===================
// FEE CATEGORIES
// ===================

export interface FeeCategory {
  id: string
  name: string
  code: string
  description?: string
  display_order: number
  is_mandatory: boolean
  is_active: boolean
  fee_structure_count?: number
  created_at?: string
  updated_at?: string
}

export interface FeeCategoryCreate {
  name: string
  code: string
  description?: string
  display_order?: number
  is_mandatory?: boolean
  is_active?: boolean
}

export type FeeCategoryUpdate = Partial<FeeCategoryCreate>

export interface FeeCategoryFilters {
  is_active?: boolean
  is_mandatory?: boolean
  search?: string
  ordering?: string
}

// ===================
// FEE STRUCTURES
// ===================

export type FeeFrequency = 'monthly' | 'quarterly' | 'half_yearly' | 'yearly' | 'one_time'
export type LateFeeType = 'none' | 'daily_fixed' | 'one_time_fixed' | 'percentage_per_month'

export interface FeeStructureListItem {
  id: string
  name: string
  description?: string
  academic_year: string
  academic_year_name: string
  grade: string | null
  grade_name: string
  grade_number: number | null
  category: string
  category_name: string
  category_code: string
  amount: number
  frequency: FeeFrequency
  frequency_display: string
  due_day_of_month: number
  late_fee_type: LateFeeType
  late_fee_type_display: string
  late_fee_value: number
  grace_period_days: number
  /** Cap on the late fee (applies to every late fee type); null = no cap. */
  max_late_fee?: number | null
  is_refundable: boolean
  is_active: boolean
  student_count: number
}

export interface FeeStructureDetail extends FeeStructureListItem {
  description?: string
  category_info: FeeCategory
  grade_info: {
    id: string
    number: number
    name: string
  } | null
  stats: {
    total_assigned: number
    pending: number
    partial: number
    paid: number
    overdue: number
    total_expected: number
    total_collected: number
  }
  created_at: string
  updated_at: string
}

export interface FeeStructureCreate {
  name: string
  description?: string
  academic_year: string
  grade?: string | null
  category: string
  amount: number
  frequency: FeeFrequency
  due_day_of_month?: number
  late_fee_type?: LateFeeType
  late_fee_value?: number
  grace_period_days?: number
  max_late_fee?: number | null
  is_refundable?: boolean
  is_active?: boolean
}

export type FeeStructureUpdate = Partial<FeeStructureCreate>

export interface FeeStructureFilters {
  academic_year?: string
  grade?: string
  category?: string
  frequency?: FeeFrequency
  is_active?: boolean
  search?: string
  ordering?: string
}

// ===================
// FEE DISCOUNTS
// ===================

export type DiscountType = 'percentage' | 'fixed'
export type DiscountCriteria = 'sibling' | 'merit' | 'staff_child' | 'scholarship' | 'financial_aid' | 'sports_quota' | 'early_bird' | 'custom'

export interface FeeDiscountListItem {
  id: string
  name: string
  code: string
  description?: string
  discount_type: DiscountType
  discount_type_display: string
  value: number
  max_discount_amount: number | null
  criteria: DiscountCriteria
  criteria_display: string
  academic_year: string | null
  academic_year_name: string
  valid_from: string | null
  valid_until: string | null
  is_combinable: boolean
  is_active: boolean
  is_currently_valid: boolean
  usage_count: number
}

export interface FeeDiscount extends FeeDiscountListItem {
  applicable_categories_info: FeeCategory[]
  created_at: string
  updated_at: string
}

export interface FeeDiscountCreate {
  name: string
  code: string
  description?: string
  discount_type: DiscountType
  value: number
  max_discount_amount?: number | null
  criteria: DiscountCriteria
  applicable_category_ids?: string[]
  academic_year?: string | null
  valid_from?: string | null
  valid_until?: string | null
  is_combinable?: boolean
  is_active?: boolean
}

export type FeeDiscountUpdate = Partial<FeeDiscountCreate>

export interface FeeDiscountFilters {
  criteria?: DiscountCriteria
  discount_type?: DiscountType
  academic_year?: string
  is_active?: boolean
  valid_only?: boolean
  search?: string
  ordering?: string
}

// ===================
// STUDENT FEES
// ===================

export type StudentFeeStatus = 'pending' | 'partial' | 'paid' | 'overdue' | 'waived' | 'cancelled'

export interface StudentFeeListItem {
  id: string
  student: string
  student_name: string
  student_admission_number: string
  student_grade: number | null
  student_section: string | null
  fee_structure: string
  fee_name: string
  category_name: string
  period_start: string
  period_end: string
  due_date: string
  base_amount: number
  discount_amount: number
  late_fee_amount: number
  final_amount: number
  paid_amount: number
  balance_due: number
  status: StudentFeeStatus
  status_display: string
  is_overdue: boolean
  days_overdue: number
}

export interface StudentFeeDetail extends StudentFeeListItem {
  student_info: {
    id: string
    name: string
    admission_number: string
    grade: number | null
    section: string | null
  }
  fee_structure_info?: FeeStructureListItem
  discounts_applied: string[]
  discounts_applied_info: FeeDiscountListItem[]
  payments: FeePaymentListItem[]
  remarks?: string
  waiver_reason?: string
  created_at: string
  updated_at: string
}

export interface StudentFeeCreate {
  student: string
  fee_structure: string
  period_start: string
  period_end: string
  due_date: string
  base_amount?: number
  discount_amount?: number
  final_amount?: number
  discount_ids?: string[]
  remarks?: string
}

export type StudentFeeUpdate = Partial<StudentFeeCreate>

export interface StudentFeeFilters {
  student?: string
  fee_structure?: string
  status?: StudentFeeStatus
  academic_year?: string
  grade?: string
  section?: string
  category?: string
  due_from?: string
  due_to?: string
  overdue_only?: boolean
  search?: string
  ordering?: string
  page?: number
}

export interface BulkAssignFeeData {
  fee_structure_id: string
  student_ids: string[]
  period_start: string
  period_end: string
  due_date: string
  discount_ids?: string[]
}

export interface BulkAssignFeeResult {
  created_count: number
  created_ids: string[]
  errors: { student_id: string; error: string }[]
}

// ===================
// FEE PAYMENTS
// ===================

export type PaymentMethod = 'cash' | 'cheque' | 'upi' | 'bank_transfer' | 'card' | 'online' | 'dd'
export type PaymentStatus = 'pending' | 'completed' | 'failed' | 'refunded' | 'cancelled'

export interface FeePaymentListItem {
  id: string
  student_fee: string
  student_name: string
  fee_name: string
  amount: number
  payment_date: string
  payment_method: PaymentMethod
  payment_method_display: string
  receipt_number: string
  transaction_id?: string
  status: PaymentStatus
  status_display: string
  created_at: string
  created_by_name: string | null
}

export interface FeePaymentDetail extends FeePaymentListItem {
  student_fee_info?: StudentFeeListItem
  cheque_number?: string
  cheque_date?: string
  bank_name?: string
  verified_by: string | null
  verified_by_info: {
    id: string
    name: string
  } | null
  verified_at: string | null
  remarks?: string
  refund_reason?: string
  created_by: string | null
  created_by_info: {
    id: string
    name: string
  } | null
  updated_at: string
}

export interface FeePaymentCreate {
  student_fee: string
  amount: number
  payment_date?: string
  payment_method: PaymentMethod
  transaction_id?: string
  cheque_number?: string
  cheque_date?: string
  bank_name?: string
  remarks?: string
}

export type FeePaymentUpdate = Partial<FeePaymentCreate>

export interface CollectPaymentData {
  student_fee_id: string
  amount: number
  payment_method: PaymentMethod
  payment_date?: string
  transaction_id?: string
  cheque_number?: string
  cheque_date?: string
  bank_name?: string
  remarks?: string
}

export interface FeePaymentFilters {
  student_fee?: string
  student?: string
  status?: PaymentStatus
  payment_method?: PaymentMethod
  date_from?: string
  date_to?: string
  receipt_prefix?: string
  search?: string
  ordering?: string
  page?: number
}

export interface PaymentReceipt {
  receipt_number: string
  payment_date: string
  student: {
    name: string
    admission_number: string
    grade: number | null
    section: string | null
  }
  fee_details: {
    name: string
    category: string
    period: string
    base_amount: string
    discount: string
    late_fee: string
    total_amount: string
  }
  payment: {
    amount: string
    method: string
    transaction_id?: string
    previous_paid: string
    balance_due: string
  }
  status: string
}

// ===================
// FEE REMINDERS
// ===================

export type ReminderType = 'due_soon' | 'overdue' | 'final_notice'
export type ReminderChannel = 'sms' | 'email' | 'whatsapp' | 'push'

export interface FeeReminder {
  id: string
  student_fee: string
  student_name: string
  reminder_type: ReminderType
  reminder_type_display: string
  channel: ReminderChannel
  channel_display: string
  sent_at: string
  sent_to: string
  is_delivered: boolean
  delivered_at: string | null
  message_content?: string
  error_message?: string
}

// ===================
// REPORTS & ANALYTICS
// ===================

export interface FeeCollectionSummary {
  academic_year: string
  total_fees_expected: number
  total_fees_collected: number
  total_outstanding: number
  collection_percentage: number
  total_students: number
  fully_paid_count: number
  partial_paid_count: number
  pending_count: number
  overdue_count: number
}

// ===================
// PAGINATION
// ===================

export interface PaginatedStudentFees {
  count: number
  next: string | null
  previous: string | null
  results: StudentFeeListItem[]
}

export interface PaginatedPayments {
  count: number
  next: string | null
  previous: string | null
  results: FeePaymentListItem[]
}

export interface PaginatedFeeStructures {
  count: number
  next: string | null
  previous: string | null
  results: FeeStructureListItem[]
}

// ===================
// FEE REMINDERS
// ===================

export interface FeeReminderSettings {
  enabled: boolean
  days_before_due: number[]
  overdue_every_days: number
  max_overdue_reminders: number
  send_sms: boolean
  send_email: boolean
}

export interface FeeReminderRunResult {
  enabled: boolean
  dry_run: boolean
  qualifying: number
  sent: number
  skipped: number
  failed: number
}

export interface FeeReminderLogEntry {
  id: string
  student_fee: string
  student_name: string
  fee_name: string
  stage: string
  channel: 'in_app' | 'sms' | 'email'
  sent_at: string
  success: boolean
  error: string
  recipients: number
}

export interface PaginatedFeeReminderLog {
  count: number
  next: string | null
  previous: string | null
  results: FeeReminderLogEntry[]
}
