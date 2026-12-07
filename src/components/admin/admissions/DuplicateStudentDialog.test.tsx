import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { DuplicateStudentDialog } from './DuplicateStudentDialog'
import { duplicateConflictFrom, type DuplicateCandidate } from './duplicateConflict'

const cand: DuplicateCandidate = {
  id: 'u1', name: 'Asha Verma', admission_number: 'SVP25001', date_of_birth: '2015-03-04',
  class_label: 'Grade 5 - A', status: 'dropped', active: false, confidence: 'high',
  reasons: ['Same name and date of birth'],
}

describe('DuplicateStudentDialog', () => {
  it('lists candidates with reasons, flags inactive, and offers both actions', () => {
    const onDifferent = vi.fn()
    const onCancel = vi.fn()
    render(<DuplicateStudentDialog candidates={[cand]} onDifferentStudent={onDifferent} onCancel={onCancel} />)
    expect(screen.getByRole('alertdialog', { name: /may already exist/i })).toBeTruthy()
    expect(screen.getByText('Asha Verma')).toBeTruthy()
    expect(screen.getByText(/dropped/)).toBeTruthy()
    expect(screen.getByText('Very likely the same student')).toBeTruthy()
    expect((screen.getByRole('link', { name: 'Open existing record' })).getAttribute('href')).toBe('/admin/students?search=SVP25001')
    fireEvent.click(screen.getByRole('button', { name: 'This is a different student' }))
    expect(onDifferent).toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: /go back/i }))
    expect(onCancel).toHaveBeenCalled()
  })

  it('disables the confirm button while submitting', () => {
    render(<DuplicateStudentDialog candidates={[cand]} isSubmitting onDifferentStudent={vi.fn()} onCancel={vi.fn()} />)
    expect((screen.getByRole('button', { name: /Admitting/ }) as HTMLButtonElement).disabled).toBe(true)
  })

  it('recognises only the 409 possible_duplicate response', () => {
    const body = { code: 'possible_duplicate', candidates: [cand] }
    expect(duplicateConflictFrom({ response: { status: 409, data: body } })?.candidates).toHaveLength(1)
    expect(duplicateConflictFrom({ response: { status: 400, data: body } })).toBeNull()
    expect(duplicateConflictFrom({ response: { status: 409, data: { code: 'other' } } })).toBeNull()
    expect(duplicateConflictFrom(new Error('x'))).toBeNull()
  })
})
