/* eslint-disable @typescript-eslint/unbound-method, @typescript-eslint/no-empty-function, no-empty-function, @typescript-eslint/no-unnecessary-type-assertion */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import axios from 'axios'
import { toast } from 'sonner'
import { renderHook, act } from '@testing-library/react'
import { downloadPdf, downloadErrorMessage, usePdfDownload } from './downloadPdf'

vi.mock('axios')
vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }))
const mocked = vi.mocked(axios, true)

describe('downloadPdf', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    localStorage.setItem('token', 'tok123')
    window.URL.createObjectURL = vi.fn(() => 'blob:x')
    window.URL.revokeObjectURL = vi.fn()
  })

  it('sends the token in the header, not the URL, and saves with the server filename', async () => {
    mocked.get.mockResolvedValue({
      data: new Blob(['%PDF-1']),
      headers: { 'content-disposition': 'attachment; filename="receipt_R1.pdf"' },
    })
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    await downloadPdf('/fees/payments/1/receipt_pdf/', 'fallback.pdf')
    const [url, config] = mocked.get.mock.calls[0]
    expect(url).toContain('/fees/payments/1/receipt_pdf/')
    expect(url).not.toContain('tok123')
    expect(config).toMatchObject({ responseType: 'blob', headers: { Authorization: 'Bearer tok123' } })
    expect(click).toHaveBeenCalled()
    expect(window.URL.revokeObjectURL).toHaveBeenCalled()
  })

  it('maps errors to readable messages', () => {
    mocked.isAxiosError.mockReturnValue(true)
    expect(downloadErrorMessage({ response: { status: 404 } })).toMatch(/not available/)
    expect(downloadErrorMessage({ response: { status: 500 } })).toMatch(/try again/)
  })

  it('toasts on failure and clears loading', async () => {
    mocked.isAxiosError.mockReturnValue(true)
    mocked.get.mockRejectedValue({ response: { status: 403 } })
    const { result } = renderHook(() => usePdfDownload())
    let ok = true
    await act(async () => {
      ok = await result.current.run('/x/')
    })
    expect(ok).toBe(false)
    expect(toast.error).toHaveBeenCalledWith('This document is not available.')
    expect(result.current.isLoading).toBe(false)
  })
})
