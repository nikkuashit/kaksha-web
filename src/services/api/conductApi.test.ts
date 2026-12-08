import { describe, it, expect, vi, beforeEach } from 'vitest'
import axios from 'axios'
import { conductApi, conductErrorMessage, ENTRY_TYPES, STAFF_ENTRY_TYPES } from './conductApi'

vi.mock('axios', async (orig) => {
  const actual = await orig<typeof import('axios')>()
  return { default: { ...actual.default, get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn(), isAxiosError: actual.default.isAxiosError } }
})
const mocked = vi.mocked(axios, true)

describe('conductApi', () => {
  beforeEach(() => vi.resetAllMocks())

  it('drops empty filters and accepts paginated lists', async () => {
    mocked.get.mockResolvedValue({ data: { results: [{ id: 'a' }] } })
    const rows = await conductApi.list({ student: 's1', entry_type: '', search: '' })
    expect(rows).toHaveLength(1)
    expect(mocked.get.mock.calls[0][0]).toContain('/conduct/entries/')
    expect(mocked.get.mock.calls[0][1]).toMatchObject({ params: { student: 's1' } })
    expect(Object.keys((mocked.get.mock.calls[0][1] as { params: object }).params)).toEqual(['student'])
  })

  it('uses the parent endpoint for my child', async () => {
    mocked.get.mockResolvedValue({ data: [] })
    await conductApi.myChild('c1')
    expect(mocked.get.mock.calls[0][0]).toContain('/conduct/my-children/c1/')
  })

  it('patches and deletes by id', async () => {
    mocked.patch.mockResolvedValue({ data: {} })
    mocked.delete.mockResolvedValue({})
    await conductApi.update('e1', { title: 'x' })
    await conductApi.remove('e1')
    expect(mocked.patch.mock.calls[0][0]).toContain('/conduct/entries/e1/')
    expect(mocked.delete.mock.calls[0][0]).toContain('/conduct/entries/e1/')
  })

  it('teachers cannot pick the counsellor type', () => {
    expect(ENTRY_TYPES).toContain('counsellor')
    expect(STAFF_ENTRY_TYPES).not.toContain('counsellor')
  })

  it('turns API errors into one line', () => {
    expect(conductErrorMessage(new Error('x'))).toMatch(/Could not save/)
  })
})

describe('conductApi.myChild (parent)', () => {
  beforeEach(() => vi.resetAllMocks())
  it('accepts a paginated payload and surfaces 404 for another child', async () => {
    mocked.get.mockResolvedValueOnce({ data: { results: [{ id: 'e1' }] } })
    expect(await conductApi.myChild('c1')).toHaveLength(1)
    mocked.get.mockRejectedValueOnce(Object.assign(new Error('nf'), { isAxiosError: true, response: { status: 404 } }))
    await expect(conductApi.myChild('other')).rejects.toBeTruthy()
  })
})
