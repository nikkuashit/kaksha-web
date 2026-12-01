/**
 * Maps between the API's fee shapes (fees/serializers.py) and the UI types in
 * fees.types.ts. Every field the fee forms edit round-trips; the only
 * UI-only values are derived ones (structure `name`, counts, stats).
 *
 * Name differences: valid_until <-> valid_to, max_discount_amount <-> max_amount,
 * due_day_of_month <-> due_day, grace_period_days <-> grace_days,
 * late_fee_value <-> late_fee_per_day (meaning depends on late_fee_type).
 */
import type {
  DiscountCriteria,
  FeeCategory,
  FeeDiscount,
  FeeDiscountCreate,
  FeeDiscountFilters,
  FeeFrequency,
  FeePaymentCreate,
  FeePaymentDetail,
  FeePaymentFilters,
  FeePaymentListItem,
  FeeStructureCreate,
  FeeStructureDetail,
  FeeStructureFilters,
  FeeStructureListItem,
  StudentFeeCreate,
  StudentFeeDetail,
  StudentFeeFilters,
  StudentFeeListItem,
  StudentFeeStatus,
  LateFeeType,
} from '../../types/fees.types'

type Raw = Record<string, any> // eslint-disable-line @typescript-eslint/no-explicit-any

const num = (v: unknown): number => (v === null || v === undefined || v === '' ? 0 : Number(v))
const str = (v: unknown): string => (v === null || v === undefined ? '' : String(v))

function clean(obj: Record<string, unknown>): Record<string, unknown> {
  for (const key of Object.keys(obj)) {
    if (obj[key] === undefined) {delete obj[key]}
  }
  return obj
}

// ---------- fee types (UI: categories) ----------

export function toFeeCategory(t: Raw): FeeCategory {
  return {
    id: t.id,
    name: t.name,
    code: t.code,
    description: t.description,
    display_order: 0,
    is_mandatory: true,
    is_active: t.is_active,
    created_at: t.created_at,
    updated_at: t.updated_at,
  }
}

export function toFeeTypePayload(data: Partial<FeeCategory>) {
  const { name, code, description, is_active } = data
  return clean({ name, code, description, is_active })
}

// ---------- structures ----------

const FREQUENCY_LABEL: Record<string, string> = {
  monthly: 'Monthly', quarterly: 'Quarterly', half_yearly: 'Half Yearly', yearly: 'Yearly', one_time: 'One Time',
}

const LATE_FEE_LABEL: Record<LateFeeType, string> = {
  none: 'None',
  daily_fixed: 'Fixed Amount Per Day',
  one_time_fixed: 'One-time Fixed Amount',
  percentage_per_month: 'Percentage Per Month',
}

export function toStructure(s: Raw): FeeStructureListItem {
  const lateType: LateFeeType = (s.late_fee_type ?? 'none') as LateFeeType
  const frequency = (s.frequency ?? 'yearly') as FeeFrequency
  return {
    id: s.id,
    description: str(s.description),
    name: [s.fee_type_name, s.grade_name].filter(Boolean).join(' - '),
    academic_year: s.academic_year,
    academic_year_name: str(s.academic_year_name),
    grade: s.grade ?? null,
    grade_name: str(s.grade_name),
    grade_number: s.grade_number ?? null,
    category: s.fee_type,
    category_name: str(s.fee_type_name),
    category_code: str(s.fee_type_code),
    amount: num(s.amount),
    frequency,
    frequency_display: FREQUENCY_LABEL[frequency] ?? str(frequency),
    due_day_of_month: num(s.due_day),
    late_fee_type: lateType,
    late_fee_type_display: LATE_FEE_LABEL[lateType] ?? str(lateType),
    late_fee_value: lateType === 'none' ? 0 : num(s.late_fee_per_day),
    grace_period_days: num(s.grace_days),
    max_late_fee: s.max_late_fee === null || s.max_late_fee === undefined ? null : num(s.max_late_fee),
    is_refundable: !!s.is_refundable,
    is_active: s.is_active,
    student_count: 0,
  }
}

export function toStructureDetail(s: Raw): FeeStructureDetail {
  return {
    ...toStructure(s),
    category_info: toFeeCategory({
      id: s.fee_type, name: s.fee_type_name, code: s.fee_type_code, is_active: true,
    }),
    grade_info: s.grade ? { id: s.grade, number: num(s.grade_number), name: str(s.grade_name) } : null,
    stats: {
      total_assigned: 0, pending: 0, partial: 0, paid: 0, overdue: 0, total_expected: 0, total_collected: 0,
    },
    created_at: str(s.created_at),
    updated_at: str(s.updated_at),
  }
}

export function toStructureFilters(f: FeeStructureFilters) {
  const { category, ...rest } = f
  return clean({ ...rest, fee_type: category })
}

export function toStructurePayload(d: Partial<FeeStructureCreate>) {
  const lateValue = d.late_fee_type === 'none' ? 0 : d.late_fee_value
  return clean({
    fee_type: d.category,
    academic_year: d.academic_year,
    grade: d.grade ?? undefined,
    amount: d.amount,
    description: d.description,
    frequency: d.frequency,
    due_day: d.due_day_of_month,
    late_fee_type: d.late_fee_type,
    late_fee_per_day: lateValue,
    grace_days: d.grace_period_days,
    max_late_fee: d.max_late_fee,
    is_refundable: d.is_refundable,
    is_active: d.is_active,
  })
}

// ---------- discounts ----------

const CRITERIA_FROM_API: Record<string, DiscountCriteria> = { staff_ward: 'staff_child' }
const CRITERIA_TO_API: Record<string, string> = { staff_child: 'staff_ward' }

export function toDiscount(d: Raw): FeeDiscount {
  const criteria = (CRITERIA_FROM_API[d.criteria] ?? d.criteria)
  const ids: string[] = d.applicable_fee_types ?? []
  const names: string[] = d.applicable_fee_type_names ?? []
  return {
    id: d.id,
    name: d.name,
    code: str(d.code),
    description: d.description,
    discount_type: d.discount_type,
    discount_type_display: str(d.discount_type_display),
    value: num(d.value),
    max_discount_amount: d.max_amount === null || d.max_amount === undefined ? null : num(d.max_amount),
    criteria,
    criteria_display: str(d.criteria_display),
    academic_year: d.academic_year ?? null,
    academic_year_name: str(d.academic_year_name),
    valid_from: d.valid_from ?? null,
    valid_until: d.valid_to ?? null,
    is_combinable: d.is_combinable ?? true,
    is_active: d.is_active,
    is_currently_valid: d.is_currently_valid ?? !!d.is_active,
    usage_count: num(d.usage_count),
    applicable_categories_info: ids.map((id, i) =>
      toFeeCategory({ id, name: names[i] ?? '', code: '', is_active: true })
    ),
    created_at: str(d.created_at),
    updated_at: str(d.updated_at),
  }
}

export function toDiscountFilters(f: FeeDiscountFilters) {
  const { criteria, discount_type, is_active, search, ordering, academic_year, valid_only } = f
  return clean({
    criteria: criteria ? CRITERIA_TO_API[criteria] ?? criteria : undefined,
    discount_type, is_active, search, ordering, academic_year, valid_only,
  })
}

export function toDiscountPayload(d: Partial<FeeDiscountCreate>) {
  return clean({
    name: d.name,
    description: d.description,
    code: d.code,
    discount_type: d.discount_type,
    value: d.value,
    max_amount: d.max_discount_amount,
    criteria: d.criteria ? CRITERIA_TO_API[d.criteria] ?? d.criteria : undefined,
    applicable_fee_types: d.applicable_category_ids,
    academic_year: d.academic_year,
    valid_from: d.valid_from,
    valid_to: d.valid_until,
    is_combinable: d.is_combinable,
    is_active: d.is_active,
  })
}

// ---------- student fees ----------

function daysOverdue(f: Raw, dueDate: string, status: string): number {
  if (f.days_overdue !== undefined && f.days_overdue !== null) {return num(f.days_overdue)}
  if (status === 'paid' || !dueDate) {return 0}
  const diff = Math.floor((Date.now() - new Date(dueDate).getTime()) / 86400000)
  return diff > 0 ? diff : 0
}

export function toStudentFee(f: Raw): StudentFeeListItem {
  const status = f.status as StudentFeeStatus
  return {
    id: f.id,
    student: f.student,
    student_name: str(f.student_name),
    student_admission_number: str(f.student_admission_number),
    student_grade: null,
    student_section: str(f.grade_name) || null,
    fee_structure: f.fee_structure,
    fee_name: str(f.fee_type_name),
    category_name: str(f.fee_type_name),
    period_start: '',
    period_end: '',
    due_date: str(f.due_date),
    base_amount: num(f.amount),
    discount_amount: num(f.discount),
    // late_fee_amount is computed by the API (StudentFee.late_fee_as_of); `balance`
    // from the API already includes it, final_amount does not.
    late_fee_amount: num(f.late_fee_amount),
    final_amount: num(f.final_amount),
    paid_amount: num(f.paid_amount),
    balance_due: num(f.balance),
    status,
    status_display: str(f.status_display),
    is_overdue: status === 'overdue' || (status !== 'paid' && daysOverdue(f, str(f.due_date), status) > 0),
    days_overdue: daysOverdue(f, str(f.due_date), status),
  }
}

export function toStudentFeeDetail(f: Raw): StudentFeeDetail {
  const base = toStudentFee(f)
  return {
    ...base,
    student_info: {
      id: f.student,
      name: base.student_name,
      admission_number: base.student_admission_number,
      grade: null,
      section: base.student_section,
    },
    discounts_applied: (f.applied_discounts ?? []) as string[],
    discounts_applied_info: [],
    payments: (f.payments ?? []).map((p: Raw) => ({
      id: p.id,
      student_fee: f.id,
      student_name: base.student_name,
      fee_name: base.fee_name,
      amount: num(p.amount),
      payment_date: str(p.payment_date),
      payment_method: p.payment_method,
      payment_method_display: str(p.payment_method),
      receipt_number: str(p.receipt_number),
      status: 'completed',
      status_display: 'Completed',
      created_at: '',
      created_by_name: null,
    })),
    created_at: str(f.created_at),
    updated_at: str(f.updated_at),
  }
}

export function toStudentFeeFilters(f: StudentFeeFilters) {
  const { category, overdue_only, status, page, student, academic_year, grade, search, ordering } = f
  return clean({
    student, academic_year, grade, search, ordering, page,
    fee_type: category,
    status: overdue_only ? 'overdue' : status,
  })
}

/** academic_year and amounts come from the structure when the UI did not set them. */
export function toStudentFeePayload(d: Partial<StudentFeeCreate>, structure?: Raw) {
  const amount = d.base_amount ?? (structure ? num(structure.amount) : undefined)
  return clean({
    student: d.student,
    fee_structure: d.fee_structure,
    academic_year: structure?.academic_year,
    amount,
    discount: d.discount_amount,
    final_amount: d.final_amount,
    due_date: d.due_date,
  })
}

// ---------- payments ----------

export function toPayment(p: Raw): FeePaymentListItem {
  return {
    id: p.id,
    student_fee: p.student_fee,
    student_name: str(p.student_name),
    fee_name: str(p.fee_type_name),
    amount: num(p.amount),
    payment_date: str(p.payment_date),
    payment_method: p.payment_method,
    payment_method_display: str(p.payment_method_display),
    receipt_number: str(p.receipt_number),
    transaction_id: p.transaction_id || undefined,
    status: 'completed',
    status_display: 'Completed',
    created_at: str(p.created_at),
    created_by_name: p.created_by_name || null,
  }
}

export function toPaymentDetail(p: Raw): FeePaymentDetail {
  return {
    ...toPayment(p),
    verified_by: null,
    verified_by_info: null,
    verified_at: null,
    remarks: p.remarks,
    created_by: p.created_by ?? null,
    created_by_info: null,
    updated_at: str(p.created_at),
  }
}

export function toPaymentFilters(f: FeePaymentFilters) {
  const { student, payment_method, date_from, date_to, search, ordering, page } = f
  return clean({ student, payment_method, from_date: date_from, to_date: date_to, search, ordering, page })
}

type PaymentWrite = Pick<FeePaymentCreate, 'amount' | 'payment_date' | 'payment_method' | 'transaction_id' |
  'cheque_number' | 'cheque_date' | 'bank_name' | 'remarks'>

/** The API has no cheque fields; keep them in remarks so they are not lost. */
export function toPaymentBody(d: PaymentWrite) {
  const extra = [
    d.cheque_number && `Cheque no. ${d.cheque_number}`,
    d.cheque_date && `Cheque date ${d.cheque_date}`,
    d.bank_name && `Bank ${d.bank_name}`,
  ].filter(Boolean).join(', ')
  const remarks = [d.remarks, extra].filter(Boolean).join(' | ')
  return clean({
    amount: d.amount,
    payment_date: d.payment_date,
    payment_method: d.payment_method,
    transaction_id: d.transaction_id,
    remarks: remarks || undefined,
  })
}
