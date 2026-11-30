/**
 * Certificate Components Exports
 */

export { CertificateStatusBadge } from './CertificateStatusBadge'
export { CertificateCard } from './CertificateCard'
export { CertificateViewer } from './CertificateViewer'
import { lazyComponent } from '@/lib/lazyComponent'

// html5-qrcode is heavy: load the scanner only when it is opened.
export const QRScanner = lazyComponent<React.ComponentProps<typeof import('./QRScanner').QRScanner>>(
  () => import('./QRScanner').then((m) => ({ default: m.QRScanner })),
  null,
)
export { VerificationResult } from './VerificationResult'
export { CertificateRequestForm } from './CertificateRequestForm'
