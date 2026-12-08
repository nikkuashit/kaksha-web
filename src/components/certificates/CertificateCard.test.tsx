import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { CertificateCard } from './CertificateCard'
import type { CertificateListItem } from '@/types/certificate.types'

const row: CertificateListItem = {
  id: 'c1', certificate_number: 'N-1', student: 's', student_name: 'Asha', template: 't',
  certificate_type: 'bonafide', certificate_type_display: 'Bonafide', issued_date: '2026-01-01',
  valid_until: null, is_valid: true, is_expired: false, verification_count: 0, created_at: '2026-01-01',
}

describe('CertificateCard on list rows', () => {
  it('treats a list row with is_valid=false (no revoked_at field) as revoked', () => {
    const { container } = render(<CertificateCard certificate={{ ...row, is_valid: false }} onDownload={vi.fn()} onRevoke={vi.fn()} />)
    expect(screen.getByText(/Revoked:/)).toBeTruthy()
    expect(container.querySelector('.text-green-500')).toBeNull()
    expect(screen.queryByText('Download')).toBeNull()
    expect(screen.queryByText('Revoke')).toBeNull()
  })

  it('shows a valid row as valid with Revoke available', () => {
    const { container } = render(<CertificateCard certificate={row} onDownload={vi.fn()} onRevoke={vi.fn()} />)
    expect(container.querySelector('.text-green-500')).not.toBeNull()
    expect(screen.getByText('Revoke')).toBeTruthy()
  })
})
