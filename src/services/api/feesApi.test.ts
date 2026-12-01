import { describe, it, expect, vi, beforeEach } from 'vitest'
import axios from 'axios'
import { feesService } from './feesApi'

vi.mock('axios')
const mocked = vi.mocked(axios, true)

describe('feesService address and field mapping', () => {
  beforeEach(() => vi.resetAllMocks())

  it('reads fee categories from /fees/fee-types/ and fills UI-only fields', async () => {
    mocked.get.mockResolvedValue({
      data: { results: [{ id: '1', name: 'Tuition', code: 'TUI', is_active: true }] },
    })
    const result = await feesService.getCategories({ is_active: true, is_mandatory: true })
    const url = mocked.get.mock.calls[0][0] as string
    expect(url).toContain('/fees/fee-types/?is_active=true')
    expect(url).not.toContain('is_mandatory')
    expect(result[0]).toMatchObject({ id: '1', name: 'Tuition', display_order: 0, is_mandatory: true })
  })

  it('sends only API fields when creating a category', async () => {
    mocked.post.mockResolvedValue({ data: { id: '2', name: 'Bus', code: 'BUS', is_active: true } })
    await feesService.createCategory({ name: 'Bus', code: 'BUS', display_order: 3, is_mandatory: false })
    expect(mocked.post.mock.calls[0][0]).toContain('/fees/fee-types/')
    expect(mocked.post.mock.calls[0][1]).toEqual({ name: 'Bus', code: 'BUS' })
  })

  it('collects payment through the student-fee action and unwraps the payment', async () => {
    mocked.post.mockResolvedValue({ data: { payment: { id: 'p1' }, updated_balance: '0.00' } })
    const payment = await feesService.collectPayment({
      student_fee_id: 'f1', amount: 10, payment_method: 'cash',
    })
    expect(mocked.post.mock.calls[0][0]).toContain('/fees/student-fees/f1/collect_payment/')
    expect(mocked.post.mock.calls[0][1]).toEqual({ amount: 10, payment_method: 'cash' })
    expect(payment.id).toBe('p1')
  })

  it('maps fee_summary to the collection summary', async () => {
    mocked.get.mockResolvedValue({
      data: {
        total_fees: '1000.00', total_collected: '400.00', total_pending: '600.00',
        collection_rate: '40.00', pending_count: 1, partial_count: 2, paid_count: 3, overdue_count: 4,
      },
    })
    const s = await feesService.getCollectionSummary('y1')
    expect(mocked.get.mock.calls[0][0]).toContain('/fees/reports/fee_summary/?academic_year=y1')
    expect(s).toMatchObject({
      total_fees_expected: 1000, total_fees_collected: 400, total_outstanding: 600,
      collection_percentage: 40, fully_paid_count: 3, partial_paid_count: 2, overdue_count: 4,
    })
  })

  it('reads receipts from generate_receipt', async () => {
    mocked.get.mockResolvedValue({
      data: { receipt_number: 'R1', payment_date: '2026-01-01', student_name: 'A', amount_paid: '50.00',
        payment_method: 'Cash', balance_due: '0.00', fee_type: 'Tuition', grade: 'Class 1', admission_number: 'X' },
    })
    const r = await feesService.getPaymentReceipt('p1')
    expect(mocked.get.mock.calls[0][0]).toContain('/fees/payments/p1/generate_receipt/')
    expect(r.receipt_number).toBe('R1')
    expect(r.payment.amount).toBe('50.00')
  })

  it('maps structures, filters and writes to the API field names', async () => {
    mocked.get.mockResolvedValue({
      data: { count: 1, next: null, previous: null, results: [{
        id: 's1', fee_type: 't1', fee_type_name: 'Tuition', fee_type_code: 'TUI', academic_year: 'y1',
        academic_year_name: '2026', grade: 'g1', grade_name: 'Class 1', grade_number: 1, amount: '5000.00',
        due_day: 10, late_fee_per_day: '25.00', max_late_fee: null, is_active: true,
      }] },
    })
    const page = await feesService.getStructures({ category: 't1', academic_year: 'y1' })
    const url = mocked.get.mock.calls[0][0] as string
    expect(url).toContain('fee_type=t1')
    expect(url).not.toContain('category=')
    expect(page.results[0]).toMatchObject({
      category: 't1', category_name: 'Tuition', amount: 5000, due_day_of_month: 10,
      late_fee_type: 'daily_fixed', late_fee_value: 25, name: 'Tuition - Class 1',
    })

    mocked.patch.mockResolvedValue({ data: { id: 's1', amount: '1' } })
    await feesService.updateStructure('s1', {
      name: 'x', category: 't1', due_day_of_month: 12, late_fee_type: 'none', frequency: 'monthly',
    })
    expect(mocked.patch.mock.calls[0][1]).toEqual({ fee_type: 't1', due_day: 12, late_fee_per_day: 0 })
  })

  it('maps student fees (balance, fee_type_name) and the overdue_only filter', async () => {
    mocked.get.mockResolvedValue({
      data: { count: 1, next: null, previous: null, results: [{
        id: 'f1', student: 'st1', student_name: 'Asha', student_admission_number: 'A1', fee_structure: 's1',
        fee_type_name: 'Tuition', grade_name: 'Class 1', amount: '1000.00', discount: '100.00',
        final_amount: '900.00', paid_amount: '400.00', balance: '500.00', status: 'overdue',
        status_display: 'Overdue', due_date: '2020-01-01',
      }] },
    })
    const page = await feesService.getStudentFees({ overdue_only: true, category: 't1' })
    const url = mocked.get.mock.calls[0][0] as string
    expect(url).toContain('status=overdue')
    expect(url).toContain('fee_type=t1')
    expect(page.results[0]).toMatchObject({
      fee_name: 'Tuition', balance_due: 500, base_amount: 1000, discount_amount: 100, is_overdue: true,
    })
    expect(page.results[0].days_overdue).toBeGreaterThan(0)
  })

  it('maps discounts both ways (staff_child <-> staff_ward, fee types)', async () => {
    mocked.post.mockResolvedValue({
      data: { id: 'd1', name: 'Staff', discount_type: 'percentage', value: '10.00', criteria: 'staff_ward',
        applicable_fee_types: ['t1'], applicable_fee_type_names: ['Tuition'], is_active: true },
    })
    const d = await feesService.createDiscount({
      name: 'Staff', code: 'S', discount_type: 'percentage', value: 10, criteria: 'staff_child',
      applicable_category_ids: ['t1'],
    })
    expect(mocked.post.mock.calls[0][1]).toEqual({
      name: 'Staff', discount_type: 'percentage', value: 10, criteria: 'staff_ward', applicable_fee_types: ['t1'],
    })
    expect(d.criteria).toBe('staff_child')
    expect(d.applicable_categories_info[0].name).toBe('Tuition')
  })

  it('maps payments and filters', async () => {
    mocked.get.mockResolvedValue({
      data: { count: 1, results: [{ id: 'p1', student_fee: 'f1', student_name: 'A', fee_type_name: 'Tuition',
        amount: '50.00', payment_date: '2026-01-01', payment_method: 'cash', payment_method_display: 'Cash',
        receipt_number: 'R1', created_by_name: '' }] },
    })
    const page = await feesService.getPayments({ date_from: '2026-01-01', date_to: '2026-01-31' })
    const url = mocked.get.mock.calls[0][0] as string
    expect(url).toContain('from_date=2026-01-01')
    expect(url).toContain('to_date=2026-01-31')
    expect(page.results[0]).toMatchObject({ fee_name: 'Tuition', amount: 50, created_by_name: null })
  })

  it('bulk assigns through generate_fees using the structure for year, grade and fee type', async () => {
    mocked.get.mockResolvedValue({ data: { id: 's1', academic_year: 'y1', grade: 'g1', fee_type: 't1' } })
    mocked.post.mockResolvedValue({ data: { created_count: 2, fees: [{ id: 'a' }, { id: 'b' }] } })
    const result = await feesService.bulkAssignFees({
      fee_structure_id: 's1', student_ids: ['st1', 'st2'], period_start: '', period_end: '', due_date: '',
    })
    expect(mocked.post.mock.calls[0][0]).toContain('/fees/student-fees/generate_fees/')
    expect(mocked.post.mock.calls[0][1]).toEqual({
      academic_year: 'y1', grade: 'g1', students: ['st1', 'st2'], fee_types: ['t1'],
    })
    expect(result).toEqual({ created_count: 2, created_ids: ['a', 'b'], errors: [] })
  })
})
