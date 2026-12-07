import { describe, expect, it } from 'vitest'
import { periodMarkState, periodMarkedCount } from './periodMarkState'

describe('period mark state', () => {
  it('reads the API count', () => {
    expect(periodMarkState({ marked: 0, is_marked: false, total_students: 30 })).toBe('none')
    expect(periodMarkState({ marked: 12, is_marked: false, total_students: 30 })).toBe('partial')
    expect(periodMarkState({ marked: 30, is_marked: true, total_students: 30 })).toBe('complete')
    expect(periodMarkedCount({ marked: 12, present_count: 11, total_students: 30 })).toBe(12)
  })
  it('still understands an older boolean payload', () => {
    expect(periodMarkState({ marked: true, total_students: 30 })).toBe('complete')
    expect(periodMarkState({ marked: false, total_students: 30 })).toBe('none')
  })
})
