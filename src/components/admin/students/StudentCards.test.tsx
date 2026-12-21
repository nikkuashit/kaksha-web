import { describe, it, expect, vi, afterEach, type Mock } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import i18n from '@/lib/i18n'
import { PHONE_QUERY } from '../../../hooks/useMediaQuery'
import { StudentsTable } from './StudentsTable'
import type { Student } from '../../../services/api/academicsApi'

vi.mock('@tanstack/react-router', async () => (await import('../../../test/routerMock')).routerMock)

const kid = (id: string, first: string, extra: Record<string, unknown> = {}) =>
  ({ id, first_name: first, last_name: 'Rao', admission_number: `A${id}`, status: 'active', section_name: '5A', roll_number: '7', gender: 'male', ...extra }) as unknown as Student
const STUDENTS = [kid('s1', 'Asha'), kid('s2', 'Bala', { status: 'transferred', roll_number: '' })]
const handlers = () => ({ onEdit: vi.fn(), onDelete: vi.fn(), onResetPassword: vi.fn(), onSort: vi.fn() })
const base = { students: STUDENTS, isLoading: false, sortField: 'first_name', sortDirection: 'asc' as const }

function setPhone(isPhone: boolean) {
  ;(window.matchMedia as unknown as Mock).mockImplementation((query: string) => ({
    matches: isPhone && query === PHONE_QUERY, media: query, onchange: null,
    addListener: vi.fn(), removeListener: vi.fn(), addEventListener: vi.fn(), removeEventListener: vi.fn(), dispatchEvent: vi.fn(),
  }))
}

afterEach(async () => { setPhone(false); await i18n.changeLanguage('en') })

describe('students list on a phone', () => {
  it('shows one card per student with the essentials, and no wide table', () => {
    setPhone(true)
    render(<StudentsTable {...base} {...handlers()} />)
    expect(screen.queryByRole('table')).toBeNull()
    const cards = within(screen.getByTestId('student-cards')).getAllByRole('listitem')
    expect(cards).toHaveLength(2)
    expect(within(cards[0]!).getByText('Asha Rao')).toBeInTheDocument()
    expect(cards[0]!.textContent).toContain('As1')
    expect(cards[0]!.textContent).toContain('5A')
    expect(cards[0]!.textContent).toContain('Roll 7')
    expect(cards[1]!.textContent).not.toContain('Roll')
    expect(within(cards[1]!).getByText('transferred')).toBeInTheDocument()
  })

  it('every action is reachable and is at least 44px', async () => {
    setPhone(true)
    const h = handlers()
    const user = userEvent.setup()
    render(<StudentsTable {...base} {...h} />)
    const card = screen.getAllByRole('listitem')[0]!
    expect(within(card).getByRole('link', { name: 'Details of Asha Rao' })).toBeInTheDocument()
    expect(within(card).getByRole('button', { name: 'Edit Asha Rao' })).toBeInTheDocument()
    expect(card.querySelector('summary[aria-label="More actions for Asha Rao"]')).not.toBeNull()
    await user.click(within(card).getByRole('button', { name: 'Edit Asha Rao' }))
    expect(h.onEdit).toHaveBeenCalledWith(STUDENTS[0])
    await user.click(within(card).getByText('Reset password'))
    expect(h.onResetPassword).toHaveBeenCalledWith(STUDENTS[0])
    await user.click(within(card).getByText('Delete'))
    expect(h.onDelete).toHaveBeenCalledWith(STUDENTS[0])
    expect(within(card).getByText('Health record').closest('a')?.getAttribute('href')).toBe('/admin/students/s1/health')
    expect(within(card).getByRole('link', { name: 'Details of Asha Rao' }).className).toContain('size-11')
  })

  it('selecting works from the cards too', async () => {
    setPhone(true)
    const onToggleStudent = vi.fn()
    render(<StudentsTable {...base} {...handlers()} selectedIds={new Set(['s1'])} onToggleStudent={onToggleStudent} onTogglePage={vi.fn()} />)
    expect((screen.getByRole('checkbox', { name: 'Select Asha Rao' }) as HTMLInputElement).checked).toBe(true)
    await userEvent.click(screen.getByRole('checkbox', { name: 'Select Bala Rao' }))
    expect(onToggleStudent).toHaveBeenCalledWith(STUDENTS[1])
  })

  it('is translated', async () => {
    setPhone(true)
    await i18n.changeLanguage('hi')
    render(<StudentsTable {...base} {...handlers()} />)
    expect(screen.getByRole('button', { name: 'Asha Rao संपादित करें' })).toBeInTheDocument()
    expect(screen.getByTestId('student-cards').textContent).toContain('रोल 7')
  })

  it('a computer still gets the table', () => {
    setPhone(false)
    render(<StudentsTable {...base} {...handlers()} />)
    expect(screen.getByRole('table')).toBeInTheDocument()
    expect(screen.queryByTestId('student-cards')).toBeNull()
  })
})
