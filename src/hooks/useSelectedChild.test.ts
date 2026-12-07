import { describe, it, expect, beforeEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useSelectedChild } from './useSelectedChild'
import type { ChildInfo } from '../types/parentDashboard.types'

const child = (id: string): ChildInfo => ({
  id, name: id, admission_number: id, section: null, grade: null, photo_url: null, status: 'active',
})
const kids = [child('a'), child('b')]

describe('useSelectedChild (WEB-PAR-F08)', () => {
  beforeEach(() => localStorage.clear())

  it('falls back to the first child', () => {
    const { result } = renderHook(() => useSelectedChild(kids))
    expect(result.current.studentId).toBe('a')
  })

  it('honours a stored selection that is one of the parent\'s children', () => {
    localStorage.setItem('selectedStudentId', 'b')
    const { result } = renderHook(() => useSelectedChild(kids))
    expect(result.current.studentId).toBe('b')
  })

  it('ignores a stored id that is not the parent\'s child', () => {
    localStorage.setItem('selectedStudentId', 'someone-else')
    const { result } = renderHook(() => useSelectedChild(kids))
    expect(result.current.studentId).toBe('a')
  })

  it('lets the parent switch child', () => {
    const { result } = renderHook(() => useSelectedChild(kids))
    act(() => result.current.select('b'))
    expect(result.current.studentId).toBe('b')
    expect(localStorage.getItem('selectedStudentId')).toBe('b')
  })

  it('moves to another child, then to none, when children disappear', () => {
    localStorage.setItem('selectedStudentId', 'b')
    const { result, rerender } = renderHook(({ c }) => useSelectedChild(c), { initialProps: { c: kids } })
    expect(result.current.studentId).toBe('b')
    rerender({ c: [child('a')] })
    expect(result.current.studentId).toBe('a')
    rerender({ c: [] })
    expect(result.current.studentId).toBe('')
  })
})
