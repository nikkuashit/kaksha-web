/* eslint-disable @typescript-eslint/unbound-method */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import '@/lib/i18n'
import { AcademicYearSwitcher, PastYearBanner } from './AcademicYearSwitcher'
import { academicsService } from '../../services/api/academicsApi'
import { getViewingYear, setViewingYear } from '../../lib/academicYear'

vi.mock('../../services/api/academicsApi', () => ({ academicsService: { getAcademicYears: vi.fn() } }))
vi.mock('../../lib/orgSlug', async (orig) => ({ ...(await orig<typeof import('../../lib/orgSlug')>()), getCurrentOrgSlug: () => 'school-a' }))

const YEARS = [
  { id: 'cur', name: '2025-2026', is_current: true },
  { id: 'old', name: '2024-2025', is_current: false },
] as never[]
const reload = vi.fn()

beforeEach(() => {
  localStorage.clear()
  reload.mockClear()
  vi.mocked(academicsService.getAcademicYears).mockResolvedValue({ results: YEARS, count: 2 } as never)
  Object.defineProperty(window, 'location', { value: { ...window.location, reload }, writable: true })
})
afterEach(() => vi.restoreAllMocks())

describe('AcademicYearSwitcher', () => {
  it('defaults to the current year and switching to a past one remembers it and reloads', async () => {
    const user = userEvent.setup()
    render(<AcademicYearSwitcher />)
    const select = (await screen.findByLabelText('Academic year')) as HTMLSelectElement
    expect(select.value).toBe('cur')
    expect(screen.getByRole('option', { name: '2025-2026 (current)' })).toBeTruthy()
    await user.selectOptions(select, 'old')
    expect(getViewingYear()).toEqual({ id: 'old', name: '2024-2025' })
    expect(reload).toHaveBeenCalledTimes(1)
  })

  it('choosing the current year again clears the choice', async () => {
    setViewingYear({ id: 'old', name: '2024-2025' })
    const user = userEvent.setup()
    render(<AcademicYearSwitcher />)
    const select = (await screen.findByLabelText('Academic year')) as HTMLSelectElement
    expect(select.value).toBe('old')
    await user.selectOptions(select, 'cur')
    expect(getViewingYear()).toBeNull()
    expect(reload).toHaveBeenCalled()
  })

  it('is not shown with a single year, and drops a remembered year that no longer exists', async () => {
    vi.mocked(academicsService.getAcademicYears).mockResolvedValue({ results: [YEARS[0]], count: 1 } as never)
    setViewingYear({ id: 'gone', name: '2019-2020' })
    render(<AcademicYearSwitcher />)
    await waitFor(() => expect(getViewingYear()).toBeNull())
    expect(screen.queryByLabelText('Academic year')).toBeNull()
  })
})

describe('PastYearBanner', () => {
  it('shows nothing for the current year', () => {
    render(<PastYearBanner />)
    expect(screen.queryByTestId('past-year-banner')).toBeNull()
  })

  it('says the year is read-only and offers the way back', async () => {
    setViewingYear({ id: 'old', name: '2024-2025' })
    const user = userEvent.setup()
    render(<PastYearBanner />)
    expect(screen.getByTestId('past-year-banner').textContent).toMatch(/You are looking at 2024-2025\. It is read-only/)
    await user.click(screen.getByRole('button', { name: 'Back to the current year' }))
    expect(getViewingYear()).toBeNull()
    expect(reload).toHaveBeenCalled()
  })
})
