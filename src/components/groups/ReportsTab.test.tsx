import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import '@/lib/i18n'
import { ReportsTab } from './ReportsTab'

vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }))
vi.mock('../../services/api/groupsApi', () => ({ groupsService: { downloadReport: vi.fn() } }))

const titles = () => screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)

describe('group ReportsTab', () => {
  it('owners get students, fees and attendance reports', () => {
    render(<ReportsTab groupId="g" isOwner />)
    expect(titles()).toHaveLength(3)
  })

  it('viewers do not get the students report (the API 403s it)', () => {
    const { container } = render(<ReportsTab groupId="g" isOwner={false} />)
    expect(titles()).toHaveLength(2)
    expect(container.querySelector('#report-students')).toBeNull()
    expect(container.querySelector('#report-fees')).not.toBeNull()
    expect(container.querySelector('#report-attendance')).not.toBeNull()
  })

  it('defaults to the safe (viewer) set when the role is not given', () => {
    const { container } = render(<ReportsTab groupId="g" />)
    expect(container.querySelector('#report-students')).toBeNull()
  })
})
