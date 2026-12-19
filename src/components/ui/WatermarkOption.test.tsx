import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import '@/lib/i18n'
import { WatermarkOption } from './WatermarkOption'
import { NO_WATERMARK, watermarkPayload, type WatermarkValue } from '../../lib/watermark'

function Harness({ onValue }: { onValue: (v: WatermarkValue) => void }) {
  const [v, setV] = useState<WatermarkValue>(NO_WATERMARK)
  return <WatermarkOption value={v} onChange={(n) => { setV(n); onValue(n) }} />
}

describe('WatermarkOption', () => {
  it('shows the text box only when switched on, and starts as DRAFT', async () => {
    const seen = vi.fn()
    const user = userEvent.setup()
    render(<Harness onValue={seen} />)
    expect(screen.queryByLabelText('Stamp text')).toBeNull()
    await user.click(screen.getByLabelText(/Mark as draft/))
    const box = screen.getByLabelText('Stamp text') as HTMLInputElement
    expect(box.value).toBe('DRAFT')
    await user.clear(box)
    await user.type(box, 'PROOF')
    expect(seen).toHaveBeenLastCalledWith({ enabled: true, text: 'PROOF' })
  })

  it('builds the request payload only when on, falling back to DRAFT for empty text', () => {
    expect(watermarkPayload(NO_WATERMARK)).toBeUndefined()
    expect(watermarkPayload({ enabled: true, text: '  ' })).toEqual({ enabled: true, text: 'DRAFT' })
    expect(watermarkPayload({ enabled: true, text: ' COPY ' })).toEqual({ enabled: true, text: 'COPY' })
  })
})
