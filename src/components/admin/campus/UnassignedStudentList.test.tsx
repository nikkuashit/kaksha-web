import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { UnassignedStudentList, UNASSIGNED_PAGE_SIZE, filterUnassigned } from './UnassignedStudentList'
import type { UnassignedStudent } from '../../../services/api/housesApi'

const mk = (n: number): UnassignedStudent[] =>
  Array.from({ length: n }, (_, i) => ({
    id: `s${i}`, full_name: `Student ${String(i).padStart(3, '0')}`, admission_number: `A${i}`, gender: 'male',
    section_name: i % 2 ? 'Class 1B' : 'Class 2A',
  }))

describe('UnassignedStudentList', () => {
  it('renders only one page of 400 rows and reveals more on demand', () => {
    render(<UnassignedStudentList rows={mk(400)} selected={new Set()} onToggle={vi.fn()} onSelectAll={vi.fn()} />)
    expect(screen.getAllByRole('checkbox')).toHaveLength(UNASSIGNED_PAGE_SIZE)
    fireEvent.click(screen.getByTestId('unassigned-show-more'))
    expect(screen.getAllByRole('checkbox')).toHaveLength(UNASSIGNED_PAGE_SIZE * 2)
  })

  it('has no show-more button when everything fits', () => {
    render(<UnassignedStudentList rows={mk(10)} selected={new Set()} onToggle={vi.fn()} onSelectAll={vi.fn()} />)
    expect(screen.queryByTestId('unassigned-show-more')).toBeNull()
  })

  it('search narrows the list and select-all applies to the matches', () => {
    const onSelectAll = vi.fn()
    render(<UnassignedStudentList rows={mk(400)} selected={new Set()} onToggle={vi.fn()} onSelectAll={onSelectAll} />)
    fireEvent.change(screen.getByTestId('unassigned-search'), { target: { value: 'student 007' } })
    expect(screen.getAllByRole('checkbox')).toHaveLength(1)
    fireEvent.click(screen.getByRole('button', { name: /select/i }))
    expect(onSelectAll).toHaveBeenCalledWith(['s7'])
  })

  it('filterUnassigned matches class and admission number', () => {
    expect(filterUnassigned(mk(4), '1b')).toHaveLength(2)
    expect(filterUnassigned(mk(4), 'a3')).toHaveLength(1)
    expect(filterUnassigned(mk(4), '  ')).toHaveLength(4)
  })
})
