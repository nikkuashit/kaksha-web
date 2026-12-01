import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { FeeBreakdownCard } from './FeeBreakdownCard'
import { createMockStudentFee } from '@/test-utils/factories'
import type { StudentFeeListItem } from '../../../types/fees.types'

describe('FeeBreakdownCard late fee', () => {
  it('shows the late fee line and a total that includes it', () => {
    const fee = createMockStudentFee({
      final_amount: 1000, base_amount: 1000, late_fee_amount: 100, balance_due: 1100, status: 'overdue',
    }) as unknown as StudentFeeListItem
    render(<FeeBreakdownCard studentFee={fee} />)
    expect(screen.queryByText('Late Fee')).not.toBeNull()
    expect(screen.getAllByText(/1,100/).length).toBeGreaterThan(0)
  })

  it('hides the late fee line when none is owed', () => {
    const fee = createMockStudentFee({ final_amount: 1000, base_amount: 1000 }) as unknown as StudentFeeListItem
    render(<FeeBreakdownCard studentFee={fee} />)
    expect(screen.queryByText('Late Fee')).toBeNull()
  })
})
