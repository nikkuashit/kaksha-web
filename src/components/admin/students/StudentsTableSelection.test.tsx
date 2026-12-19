import { describe, it, expect, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { StudentsTable } from './StudentsTable'
import type { Student } from '../../../services/api/academicsApi'

vi.mock('@tanstack/react-router', async () => (await import('../../../test/routerMock')).routerMock)

const kid = (id: string, first: string) => ({ id, first_name: first, last_name: 'Rao', admission_number: id, status: 'active', section_name: '5A', roll_number: '1', gender: 'male' }) as unknown as Student
const STUDENTS = [kid('s1', 'Asha'), kid('s2', 'Bala')]
const base = { students: STUDENTS, isLoading: false, onEdit: vi.fn(), onDelete: vi.fn(), onResetPassword: vi.fn(), sortField: 'first_name', sortDirection: 'asc' as const, onSort: vi.fn() }

describe('StudentsTable selection', () => {
  it('has no checkboxes unless selection is wired in', () => {
    render(<StudentsTable {...base} />)
    expect(screen.queryAllByRole('checkbox')).toHaveLength(0)
  })

  it('toggles one student and the whole page', async () => {
    const onToggleStudent = vi.fn()
    const onTogglePage = vi.fn()
    const user = userEvent.setup()
    render(<StudentsTable {...base} selectedIds={new Set(['s1'])} onToggleStudent={onToggleStudent} onTogglePage={onTogglePage} />)
    const asha = screen.getByRole('checkbox', { name: 'Select Asha Rao' }) as HTMLInputElement
    expect(asha.checked).toBe(true)
    expect((screen.getByRole('checkbox', { name: 'Select Bala Rao' }) as HTMLInputElement).checked).toBe(false)
    await user.click(screen.getByRole('checkbox', { name: 'Select Bala Rao' }))
    expect(onToggleStudent).toHaveBeenCalledWith(STUDENTS[1])
    const all = screen.getByRole('checkbox', { name: 'Select all students on this page' }) as HTMLInputElement
    expect(all.checked).toBe(false) // one of two: not "all"
    expect(all.indeterminate).toBe(true)
    await user.click(all)
    expect(onTogglePage).toHaveBeenCalledWith(true)
  })

  it('shows the page checkbox as fully ticked when every row is selected', async () => {
    const onTogglePage = vi.fn()
    render(<StudentsTable {...base} selectedIds={new Set(['s1', 's2'])} onToggleStudent={vi.fn()} onTogglePage={onTogglePage} />)
    const all = screen.getByRole('checkbox', { name: 'Select all students on this page' }) as HTMLInputElement
    expect(all.checked).toBe(true)
    await userEvent.click(all)
    expect(onTogglePage).toHaveBeenCalledWith(false)
    expect(within(screen.getAllByRole('row')[1]).getByRole('checkbox')).toBeTruthy()
  })
})
