import { describe, it, expect, vi, beforeEach } from 'vitest'
import { academicsService } from './academicsApi'

const { post } = vi.hoisted(() => ({ post: vi.fn() }))
vi.mock('axios', async (orig) => {
  const actual = await orig<typeof import('axios')>()
  return { ...actual, default: { ...actual.default, post } }
})

beforeEach(() => {
  post.mockReset()
  post.mockResolvedValue({ data: {} })
})

describe('academicsService.uploadStudentPhoto', () => {
  it('sends the academic year id (a uuid string) as academic_year_id', async () => {
    const file = new File(['x'], 'p.png', { type: 'image/png' })
    await academicsService.uploadStudentPhoto('stu-1', file, '3f2a-uuid')
    const form = post.mock.calls[0][1] as FormData
    expect(form.get('academic_year_id')).toBe('3f2a-uuid')
    expect(form.get('image')).toBeTruthy()
  })

  it('omits academic_year_id when none is given', async () => {
    await academicsService.uploadStudentPhoto('stu-1', new File(['x'], 'p.png'))
    expect((post.mock.calls[0][1] as FormData).has('academic_year_id')).toBe(false)
  })
})
