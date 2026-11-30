import { describe, it, expect } from 'vitest'
import { render } from '@testing-library/react'
import { CertificateViewer } from './CertificateViewer'
import type { Certificate } from '@/types/certificate.types'

describe('CertificateViewer (WEB-ADM-CERT-U05)', () => {
  it('neutralises script and event-handler payloads but keeps safe markup', () => {
    ;(window as unknown as { __pwned?: boolean }).__pwned = false
    const cert = {
      certificate_type_display: 'Bonafide',
      certificate_number: 'C-1',
      issued_date: '2025-01-01',
      rendered_content:
        '<h1>Hello</h1><img src="x" onerror="window.__pwned=true"><script>window.__pwned=true</script>',
    } as unknown as Certificate

    const { container } = render(
      <CertificateViewer certificate={cert} isOpen onClose={() => {}} />,
    )
    expect(container.querySelector('h1')?.textContent).toBe('Hello')
    expect(container.querySelector('script')).toBeNull()
    expect(container.querySelector('[onerror]')).toBeNull()
    expect((window as unknown as { __pwned?: boolean }).__pwned).toBe(false)
  })
})
