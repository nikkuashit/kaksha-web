import { describe, it, expect } from 'vitest'
import { render } from '@testing-library/react'
import { QRCertificatePreview, type CertificateData } from './QRCertificatePreview'

const cert = (qrCodeData: string): CertificateData => ({
  id: '1', certificateNumber: 'C-1', type: 'bonafide', title: 'Bonafide', recipientName: 'A B',
  issuedDate: '2026-01-01', issuedBy: 'Principal', verificationUrl: 'https://x/verify/1',
  qrCodeData, status: 'valid', schoolName: 'School',
})

const paths = (c: HTMLElement) => c.querySelector('svg path[fill="#000000"]')?.getAttribute('d')

describe('QRCertificatePreview QR', () => {
  it('renders a real QR whose pattern depends on the value', () => {
    const a = render(<QRCertificatePreview certificate={cert('https://x/verify/1')} />)
    const pa = paths(a.container)
    expect(pa && pa.length).toBeGreaterThan(100)
    const b = render(<QRCertificatePreview certificate={cert('https://x/verify/2-different-payload')} />)
    expect(paths(b.container)).not.toBe(pa)
  })
})
