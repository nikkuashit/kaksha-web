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

  it('drops the Wellbeing section entirely when it becomes empty', () => {
    expect(sectionsForRole(all, 'group_admin', true).map((s) => s.id)).not.toContain('wellbeing')
  })

  it('keeps the full navigation for owners (not a viewer)', () => {
    expect(sectionsForRole(all, 'group_admin', false)).toBe(all)
    expect(sectionsForRole(all, 'group_admin')).toBe(all)
  })
})
