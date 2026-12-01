import { describe, it, expect, vi, beforeEach } from 'vitest'
import axios from 'axios'
import { timetableService } from './timetableApi'
import { academicsService } from './academicsApi'

const lastUrl = (spy: { mock: { calls: unknown[][] } }) => spy.mock.calls[0][0] as string

describe('timetableService addresses (API serves /timetable/*)', () => {
  beforeEach(() => vi.restoreAllMocks())

  it('lists periods/templates/substitutions under /timetable/', async () => {
    const get = vi.spyOn(axios, 'get').mockResolvedValue({ data: [] })
    await timetableService.getPeriods()
    expect(lastUrl(get)).toMatch(/\/timetable\/periods\/$/)
    get.mockClear()
    await timetableService.getTimetableTemplates()
    expect(lastUrl(get)).toMatch(/\/timetable\/templates\/$/)
    get.mockClear()
    await timetableService.getSubstitutions()
    expect(lastUrl(get)).toMatch(/\/timetable\/substitutions\/$/)
  })

  it('uses underscore actions and the API query names', async () => {
    const get = vi.spyOn(axios, 'get').mockResolvedValue({ data: [] })
    await timetableService.getSectionTimetable('s1', 't1')
    expect(lastUrl(get)).toMatch(/\/timetable\/entries\/section_timetable\/$/)
    expect((get.mock.calls[0][1] as { params: unknown }).params).toMatchObject({ section: 's1', template: 't1' })
    get.mockClear()
    await timetableService.getTeacherSchedule('e1')
    expect(lastUrl(get)).toMatch(/\/timetable\/entries\/teacher_schedule\/$/)
    expect((get.mock.calls[0][1] as { params: unknown }).params).toMatchObject({ teacher: 'e1' })
    get.mockClear()
    await timetableService.getMySchedule()
    expect(lastUrl(get)).toMatch(/\/timetable\/entries\/my_schedule\/$/)
    get.mockClear()
    await timetableService.getSectionWeekly('s1')
    expect(lastUrl(get)).toMatch(/\/timetable\/entries\/section_weekly\/$/)
  })

  it('posts set_default, approve and bulk_create in the API shape', async () => {
    const post = vi.spyOn(axios, 'post').mockResolvedValue({ data: [] })
    await timetableService.setDefaultTemplate('t1')
    expect(lastUrl(post)).toMatch(/\/timetable\/templates\/t1\/set_default\/$/)
    post.mockClear()
    await timetableService.approveSubstitution('x1')
    expect(lastUrl(post)).toMatch(/\/timetable\/substitutions\/x1\/approve\/$/)
    post.mockClear()
    await timetableService.bulkCreateEntries('t1', [
      { section: 's', day_of_week: 0, period: 'p', subject: 'sub', teacher: 'e', room: '1' },
    ])
    expect(lastUrl(post)).toMatch(/\/timetable\/entries\/bulk_create\/$/)
    expect(post.mock.calls[0][1]).toEqual({
      entries: [{ section: 's', day_of_week: 0, period: 'p', subject: 'sub', teacher: 'e', room: '1', template: 't1' }],
    })
  })
})

describe('academicsService.getParentsForLinking', () => {
  it('reads the school-scoped /academics/parents/ list and maps it', async () => {
    const get = vi.spyOn(axios, 'get').mockResolvedValue({
      data: { results: [{ id: 'u1', first_name: 'A', last_name: 'B', full_name: 'A B', phone: '9', email: '', student_names: ['X'] }] },
    })
    const rows = await academicsService.getParentsForLinking('A')
    expect(lastUrl(get)).toMatch(/\/academics\/parents\/$/)
    expect(rows).toEqual([{ id: 'u1', name: 'A B', phone: '9', email: undefined, children_count: 1 }])
  })
})

describe('timetableService.getMySectionWeekly', () => {
  it('calls my_section_weekly with the optional student id', async () => {
    vi.restoreAllMocks()
    const get = vi.spyOn(axios, 'get').mockResolvedValue({ data: {} })
    await timetableService.getMySectionWeekly('st1')
    expect(lastUrl(get)).toMatch(/\/timetable\/entries\/my_section_weekly\/$/)
    expect((get.mock.calls[0][1] as { params: unknown }).params).toEqual({ student: 'st1' })
  })
})
