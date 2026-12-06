import { describe, it, expect, vi, beforeEach } from 'vitest'
import axios from 'axios'
import {
  createHomework, deleteHomework, getRoster, gradeSubmission, homeworkErrorMessage, listHomework, updateHomework,
} from './homeworkApi'

const url = (spy: { mock: { calls: unknown[][] } }) => spy.mock.calls[0][0] as string

describe('homeworkApi', () => {
  beforeEach(() => vi.restoreAllMocks())

  it('lists under /academics/homework/ and drops empty filters', async () => {
    const get = vi.spyOn(axios, 'get').mockResolvedValue({ data: { results: [] } })
    await listHomework({ section: 's1', search: '', status: 'open' })
    expect(url(get)).toMatch(/\/academics\/homework\/$/)
    expect((get.mock.calls[0][1] as { params: unknown }).params).toEqual({ section: 's1', status: 'open' })
  })

  it('creates with multipart form data including the attachment', async () => {
    const post = vi.spyOn(axios, 'post').mockResolvedValue({ data: {} })
    const file = new File(['x'], 'a.pdf')
    await createHomework({ title: 'T', description: '', section: 's', subject: 'u', due_date: '2030-01-01', attachment: file })
    const fd = post.mock.calls[0][1] as FormData
    expect(fd.get('title')).toBe('T')
    expect(fd.get('attachment')).toBeInstanceOf(File)
    expect(fd.has('description')).toBe(false)
  })

  it('patches, reads the roster, grades and deletes at the right addresses', async () => {
    const patch = vi.spyOn(axios, 'patch').mockResolvedValue({ data: {} })
    await updateHomework('h1', { title: 'N', remove_attachment: true })
    expect(url(patch)).toMatch(/\/academics\/homework\/h1\/$/)
    expect((patch.mock.calls[0][1] as FormData).get('remove_attachment')).toBe('true')

    const get = vi.spyOn(axios, 'get').mockResolvedValue({ data: {} })
    await getRoster('h1')
    expect(url(get)).toMatch(/\/academics\/homework\/h1\/submissions\/$/)

    const post = vi.spyOn(axios, 'post').mockResolvedValue({ data: {} })
    await gradeSubmission('h1', 's9', { marks_obtained: 5, max_marks: 10 })
    expect(url(post)).toMatch(/\/academics\/homework\/h1\/submissions\/s9\/grade\/$/)

    vi.spyOn(axios, 'delete').mockResolvedValueOnce({ data: { archived: true } })
    expect(await deleteHomework('h1')).toEqual({ archived: true })
    vi.spyOn(axios, 'delete').mockResolvedValueOnce({ data: '' })
    expect(await deleteHomework('h2')).toEqual({ archived: false })
  })

  it('turns DRF errors into short messages', () => {
    expect(homeworkErrorMessage({ response: { data: { detail: 'Nope' } } })).toBe('Nope')
    expect(homeworkErrorMessage({ response: { data: { due_date: ['Too early'] } } })).toBe('Too early')
    expect(homeworkErrorMessage(new Error('x'), 'fallback')).toBe('fallback')
  })
})
