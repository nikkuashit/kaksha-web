import { describe, it, expect } from 'vitest'
import { buildAdminSections } from './adminNav'
import { sectionsForRole } from './adminRoleNav'

const all = buildAdminSections(false)
const ids = (sections: ReturnType<typeof sectionsForRole>) => sections.flatMap((s) => s.items.map((i) => i.id))

describe('group viewer navigation', () => {
  it('hides the behaviour and nurse pages the API blocks for viewers', () => {
    expect(ids(all)).toContain('behaviour')
    const viewer = ids(sectionsForRole(all, 'group_admin', true))
    expect(viewer).not.toContain('behaviour')
    expect(viewer).not.toContain('nurse')
    expect(viewer).toContain('students')
  })

  it('keeps Wellbeing for the call task queue and the locator (behaviour and nurse are hidden), and still drops a section that empties', () => {
    const wellbeing = sectionsForRole(all, 'group_admin', true).find((s) => s.id === 'wellbeing')
    expect(wellbeing?.items.map((i) => i.id)).toEqual(['call-tasks', 'timetable-locate'])
    expect(wellbeing?.href).toBe('/admin/call-tasks')
    const onlyHidden = all.filter((s) => s.id === 'wellbeing').map((s) => ({ ...s, items: s.items.filter((i) => i.id !== 'call-tasks' && i.id !== 'timetable-locate') }))
    expect(sectionsForRole(onlyHidden, 'group_admin', true)).toEqual([])
  })

  it('keeps the full navigation for owners (not a viewer)', () => {
    expect(sectionsForRole(all, 'group_admin', false)).toBe(all)
    expect(sectionsForRole(all, 'group_admin')).toBe(all)
  })
})
