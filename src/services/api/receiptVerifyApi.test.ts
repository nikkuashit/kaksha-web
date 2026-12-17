/* eslint-disable @typescript-eslint/unbound-method */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import axios from 'axios'
import { checkReceipt } from './receiptVerifyApi'

vi.mock('axios')
const get = vi.mocked(axios.get)

describe('checkReceipt', () => {
  beforeEach(() => vi.clearAllMocks())

  it('asks the public endpoint with the number and code, encoded, and no auth header', async () => {
    get.mockResolvedValue({ status: 200, data: { valid: true, school_name: 'S', receipt_number: 'RCP/1' } })
    const out = await checkReceipt('RCP/1', 'AB CD')
    expect(out.state).toBe('valid')
    const [url, options] = get.mock.calls[0]
    expect(url).toMatch(/\/fees\/receipts\/verify\/RCP%2F1\/AB%20CD\/$/)
    expect(JSON.stringify(options)).not.toMatch(/Authorization/i)
  })

  it('maps 404 to invalid, other statuses and failures to error', async () => {
    get.mockResolvedValue({ status: 404, data: { valid: false } })
    expect((await checkReceipt('a', 'b')).state).toBe('invalid')
    get.mockResolvedValue({ status: 500, data: {} })
    expect((await checkReceipt('a', 'b')).state).toBe('error')
    get.mockRejectedValue(new Error('offline'))
    expect((await checkReceipt('a', 'b')).state).toBe('error')
    get.mockResolvedValue({ status: 200, data: { valid: false } })       // never sent by the API: do not call it genuine
    expect((await checkReceipt('a', 'b')).state).toBe('error')
  })
})
