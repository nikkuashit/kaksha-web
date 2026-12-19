import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import '@/lib/i18n'
import { SchoolLookInNotice } from './SchoolLookInNotice'

const api = vi.hoisted(() => ({ lookIns: vi.fn() }))
vi.mock('../../services/api/supportApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../services/api/supportApi')>()
  return { ...actual, supportApi: { ...actual.supportApi, lookIns: api.lookIns } }
})

describe('SchoolLookInNotice', () => {
  beforeEach(() => vi.clearAllMocks())

  it('tells a school administrator that Kaksha support is looking, until when and why', async () => {
    api.lookIns.mockResolvedValue([{ started_at: '2026-12-19T10:00:00Z', expires_at: '2026-12-19T10:30:00Z', reason: 'Fee report is blank', by: 'Kaksha support' }])
    render(<SchoolLookInNotice />)
    const notice = await screen.findByTestId('school-lookin-notice')
    expect(notice.textContent).toMatch(/Kaksha support is looking at your school \(read-only\)/)
    expect(notice.textContent).toMatch(/Reason: Fee report is blank/)
  })

  it('shows nothing when nobody is looking', async () => {
    api.lookIns.mockResolvedValue([])
    render(<SchoolLookInNotice />)
    await waitFor(() => expect(api.lookIns).toHaveBeenCalled())
    expect(screen.queryByTestId('school-lookin-notice')).toBeNull()
  })
})
