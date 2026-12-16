import { describe, it, expect, vi, beforeEach } from 'vitest'
import axios from 'axios'
import { examsService } from './examsApi'

vi.mock('axios', async (importOriginal) => {
  const actual = await importOriginal<typeof import('axios')>()
  return { ...actual, default: { ...actual.default, get: vi.fn() } }
})

const get = axios.get as unknown as ReturnType<typeof vi.fn>
const row = { student_id: 's1', student_name: 'Aman Verma', roll_number: '1', marks_obtained: 40, is_absent: false, percentage: 80, grade: 'A', remarks: '', mark_id: 'm1' }

describe('examsService.getMarksByExam', () => {
  beforeEach(() => get.mockReset())

  it('returns the student rows from the by-exam response object (the marks sheet maps over them)', async () => {
    get.mockResolvedValue({ data: { exam_id: 'e1', exam_name: 'Unit test', max_marks: 50, stats: { total_students: 1 }, students: [row] } })
    const rows = await examsService.getMarksByExam('e1')
    expect(Array.isArray(rows)).toBe(true)
    expect(rows).toEqual([row])
    expect(get.mock.calls[0][1].params).toEqual({ exam_id: 'e1' })
  })

  it('still accepts a bare list', async () => {
    get.mockResolvedValue({ data: [row] })
    expect(await examsService.getMarksByExam('e1')).toEqual([row])
  })

  it('never returns a non-array, whatever the server sends', async () => {
    for (const data of [null, {}, { students: null }, { students: 'x' }, 'oops']) {
      get.mockResolvedValue({ data })
      const rows = await examsService.getMarksByExam('e1')
      expect(Array.isArray(rows)).toBe(true)
      expect(rows).toEqual([])
    }
  })
})
