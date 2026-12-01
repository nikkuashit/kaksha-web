import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { WeeklyGrid } from './WeeklyGrid'
import { TeacherScheduleView } from './TeacherScheduleView'
import { SubstitutionRow } from './SubstitutionsPanel'
import { PeriodType, SubstitutionStatus, type SubstitutionEntry, type TimetableEntry, type WeeklyTimetable } from '../../types/timetable.types'

const entry = {
  id: 'e1', template: 't', section: 's', section_name: '5-A', day_of_week: 0, day_name: 'Monday',
  period: 'p1', period_name: 'P1', period_start_time: '08:00:00', period_end_time: '08:45:00',
  period_type: PeriodType.REGULAR, subject: 'm', subject_name: 'Maths', teacher: 'x',
  teacher_name: 'Asha Rao', room: '12', is_active: true, created_at: '', updated_at: '',
} as TimetableEntry

describe('timetable views', () => {
  it('renders filled and empty slots of the weekly grid', () => {
    const data: WeeklyTimetable = {
      section_id: 's', section_name: '5-A', academic_year: '2026', template_name: 'T',
      days: [{ day: 0, day_name: 'Monday', periods: { p1: entry } }],
      periods: [
        { id: 'p1', name: 'P1', start_time: '08:00:00', end_time: '08:45:00', period_type: PeriodType.REGULAR, display_order: 1, is_active: true, duration_minutes: 45, created_at: '', updated_at: '' },
        { id: 'p2', name: 'P2', start_time: '08:45:00', end_time: '09:30:00', period_type: PeriodType.REGULAR, display_order: 2, is_active: true, duration_minutes: 45, created_at: '', updated_at: '' },
      ],
    }
    render(<WeeklyGrid data={data} />)
    expect(screen.getByText('Maths')).toBeTruthy()
    expect(screen.getByText(/Asha Rao/)).toBeTruthy()
    expect(screen.getAllByText('-').length).toBeGreaterThan(5)
  })

  it('renders the teacher schedule and its empty state', () => {
    const { rerender } = render(
      <TeacherScheduleView data={{ teacher_id: 'x', teacher_name: 'A', total_periods: 1, schedule: [{ day: 0, day_name: 'Monday', entries: [entry] }] }} />
    )
    expect(screen.getByText('Monday')).toBeTruthy()
    expect(screen.getByText('5-A - Maths')).toBeTruthy()
    rerender(<TeacherScheduleView data={{ teacher_id: 'x', teacher_name: 'A', total_periods: 0, schedule: [] }} />)
    expect(screen.getByText(/No classes are assigned/)).toBeTruthy()
  })

  it('offers only valid substitution actions per status', () => {
    const sub = { id: 'u1', status: SubstitutionStatus.PENDING, date: '2026-12-02', section_name: '5-A', subject_name: 'Maths', period_name: 'P1', original_teacher_name: 'A', substitute_teacher_name: 'B' } as SubstitutionEntry
    const onAction = vi.fn()
    const { rerender } = render(<table><tbody><SubstitutionRow sub={sub} onAction={onAction} /></tbody></table>)
    fireEvent.click(screen.getByText('Approve'))
    expect(onAction).toHaveBeenCalledWith('approve', 'u1')
    rerender(<table><tbody><SubstitutionRow sub={{ ...sub, status: SubstitutionStatus.COMPLETED }} onAction={onAction} /></tbody></table>)
    expect(screen.queryByText('Approve')).toBeNull()
    expect(screen.queryByText('Cancel')).toBeNull()
  })
})
