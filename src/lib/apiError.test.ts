import { describe, it, expect } from 'vitest'
import { apiErrorMessage } from './apiError'

const err = (data: unknown) => ({ response: { data } })

describe('apiErrorMessage', () => {
  it('reads detail, error, or the first field message', async () => {
    expect(await apiErrorMessage(err({ detail: 'No.' }), 'x')).toBe('No.')
    expect(await apiErrorMessage(err({ error: 'Section not found' }), 'x')).toBe('Section not found')
    expect(await apiErrorMessage(err({ term: ['This field is required.'] }), 'x')).toBe('This field is required.')
  })

  it('reads the message out of a blob body (a failed file download)', async () => {
    const blob = new Blob([JSON.stringify({ error: 'No active students found in this section' })], { type: 'application/json' })
    expect(await apiErrorMessage(err(blob), 'x')).toBe('No active students found in this section')
  })

  it('falls back when there is nothing readable', async () => {
    expect(await apiErrorMessage(new Error('boom'), 'Failed')).toBe('Failed')
    expect(await apiErrorMessage(err(new Blob(['<html>500</html>'])), 'Failed')).toBe('Failed')
    expect(await apiErrorMessage(err(null), 'Failed')).toBe('Failed')
  })
})
