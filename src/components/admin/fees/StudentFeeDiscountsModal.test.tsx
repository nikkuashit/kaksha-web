import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { StudentFeeDiscountsModal, discountErrorMessage, isApplicable } from './StudentFeeDiscountsModal'
import { createMockStudentFee } from '@/test-utils/factories'
import type { StudentFeeListItem } from '../../../types/fees.types'

const applyAsync = vi.fn()
const removeAsync = vi.fn()
let applied: string[] = []

const disc = (id: string, name: string, extra = {}) => ({
  id, name, discount_type: 'percentage', value: 10, is_active: true, is_currently_valid: true,
  is_combinable: true, applicable_categories_info: [], ...extra,
})
const discounts = [
  disc('d1', 'Sibling'),
  disc('d2', 'Expired', { is_currently_valid: false }),
  disc('d3', 'Staff only', { applicable_categories_info: [{ name: 'Transport' }] }),
  disc('d4', 'Solo', { is_combinable: false }),
]

vi.mock('../../../hooks/useFees', () => ({
  useStudentFee: () => ({ data: { discounts_applied: applied } }),
  useFeeDiscounts: () => ({ data: discounts }),
  useApplyDiscount: () => ({ mutateAsync: applyAsync, isPending: false }),
  useRemoveDiscount: () => ({ mutateAsync: removeAsync, isPending: false }),
}))

const fee = (o = {}) => createMockStudentFee({ category_name: 'Tuition Fee', ...o }) as unknown as StudentFeeListItem

describe('StudentFeeDiscountsModal', () => {
  beforeEach(() => { applied = []; applyAsync.mockReset(); removeAsync.mockReset() })

  it('lists only valid, applicable discounts', () => {
    render(<StudentFeeDiscountsModal isOpen onClose={() => {}} studentFee={fee()} />)
    const opts = screen.getAllByRole('option').map((o) => o.textContent)
    expect(opts.some((t) => t?.includes('Sibling'))).toBe(true)
    expect(opts.some((t) => t?.includes('Solo') && t?.includes('cannot be combined'))).toBe(true)
    expect(opts.some((t) => t?.includes('Expired'))).toBe(false)
    expect(opts.some((t) => t?.includes('Staff only'))).toBe(false)
  })

  it('applies the chosen discount and shows API errors readably', async () => {
    applyAsync.mockRejectedValueOnce({ response: { data: { error: 'A non-combinable discount cannot be combined with another discount.' } } })
    render(<StudentFeeDiscountsModal isOpen onClose={() => {}} studentFee={fee()} />)
    fireEvent.change(screen.getByLabelText('Apply a discount'), { target: { value: 'd4' } })
    fireEvent.click(screen.getByText('Apply discount'))
    await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('non-combinable'))
    expect(applyAsync).toHaveBeenCalledWith({ studentFeeId: expect.any(String), discountId: 'd4' })
  })

  it('removes an applied discount', async () => {
    applied = ['d1']
    removeAsync.mockResolvedValue({})
    render(<StudentFeeDiscountsModal isOpen onClose={() => {}} studentFee={fee()} />)
    fireEvent.click(screen.getByText('Remove'))
    await waitFor(() => expect(removeAsync).toHaveBeenCalledWith({ studentFeeId: expect.any(String), discountId: 'd1' }))
  })

  it('hides apply/remove once payments exist', () => {
    applied = ['d1']
    render(<StudentFeeDiscountsModal isOpen onClose={() => {}} studentFee={fee({ paid_amount: 100 })} />)
    expect(screen.queryByText('Remove')).toBeNull()
    expect(screen.queryByText('Apply discount')).toBeNull()
    expect(screen.getByText(/cannot be changed once payment has started/)).toBeTruthy()
  })
})

describe('helpers', () => {
  it('discountErrorMessage handles DRF shapes', () => {
    expect(discountErrorMessage({ response: { data: { error: 'x' } } })).toBe('x')
    expect(discountErrorMessage({ response: { data: { valid_to: ['bad', 'worse'] } } })).toBe('bad worse')
    expect(discountErrorMessage(new Error('net'))).toMatch(/Could not update/)
  })
  it('isApplicable respects validity', () => {
    expect(isApplicable(disc('a', 'a', { is_currently_valid: false }) as never, fee())).toBe(false)
  })
})
