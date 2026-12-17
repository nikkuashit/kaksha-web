import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import '@/lib/i18n'
import { studentLeaveApi, type ChildLeaveSummary } from '@/services/api/studentLeaveApi'
import { ChildLeaveCard } from './ChildLeaveCard'
import { wrap } from './testUtils'

vi.mock('@tanstack/react-router', () => ({
  Link: ({ to, search, children, ...rest }: { to: string; search?: { child?: string }; children: ReactNode }) => (
    <a href={`${to}?child=${search?.child ?? ''}`} {...rest}>{children}</a>
  ),
}))

const row = (over: Partial<ChildLeaveSummary> = {}): ChildLeaveSummary => ({
  student_id: 's1', student_name: 'Aarav', pending_count: 0, upcoming: [], ...over,
})
const up = (status: 'approved' | 'pending') => ({
  id: 'r1', from_date: '2026-12-12', to_date: '2026-12-14', status, half_day: false, session: '' as const, reason_type: 'sick' as const,
})

describe('ChildLeaveCard', () => {
  beforeEach(() => vi.restoreAllMocks())

  it('shows the next leave with its status and links to the leave page for this child', async () => {
    vi.spyOn(studentLeaveApi, 'childrenSummary').mockResolvedValue([row({ upcoming: [up('approved')] }), row({ student_id: 's2' })])
    wrap(<ChildLeaveCard childId="s1" />)
    expect(await screen.findByText('Approved 12-14 Dec')).toBeTruthy()
    expect(screen.getByTestId('child-leave-card').getAttribute('href')).toBe('/parent/leave?child=s1')
  })

  it('says none planned, and mentions other waiting requests', async () => {
    vi.spyOn(studentLeaveApi, 'childrenSummary').mockResolvedValue([row()])
    const { unmount } = wrap(<ChildLeaveCard childId="s1" />)
    expect(await screen.findByText('No leave planned')).toBeTruthy()
    unmount()
    vi.spyOn(studentLeaveApi, 'childrenSummary').mockResolvedValue([row({ pending_count: 2, upcoming: [up('approved')] })])
    wrap(<ChildLeaveCard childId="s1" />)
    expect(await screen.findByText('2 waiting for approval')).toBeTruthy()
  })

  it('shows a quiet error line when the summary cannot load', async () => {
    vi.spyOn(studentLeaveApi, 'childrenSummary').mockRejectedValue(new Error('x'))
    wrap(<ChildLeaveCard childId="s1" />)
    expect(await screen.findByText('Could not load leave')).toBeTruthy()
  })
})
