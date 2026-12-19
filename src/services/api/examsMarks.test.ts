/* eslint-disable @typescript-eslint/unbound-method */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import axios from 'axios'
import { examsService } from './examsApi'

vi.mock('axios')

describe('saving marks from the Exams page', () => {
  beforeEach(() => vi.clearAllMocks())

  it('posts to the real bulk address and sends every mark as submitted', async () => {
    vi.mocked(axios.post).mockResolvedValue({ data: { created: 2, updated: 0 } })
    const result = await examsService.bulkCreateMarks('exam-1', [
      { student_id: 's1', marks_obtained: 42 },
      { student_id: 's2', marks_obtained: null, is_absent: true },
    ])
    expect(result).toEqual({ created: 2, updated: 0 })
    const [url, body] = vi.mocked(axios.post).mock.calls[0]
    expect(String(url)).toMatch(/\/academics\/student-marks\/bulk\/$/)
    expect(String(url)).not.toMatch(/bulk-create/)
    expect(body).toEqual({
      exam_id: 'exam-1',
      marks: [
        { student_id: 's1', marks_obtained: 42, status: 'submitted' },
        { student_id: 's2', marks_obtained: null, is_absent: true, status: 'submitted' },
      ],
    })
  })
})
