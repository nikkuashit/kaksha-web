/**
 * Certificate Status Badge Component
 *
 * Displays status badge for certificate requests and certificates
 */

import { type CertificateRequestStatus } from '@/types/certificate.types'
import { REQUEST_STATUS_LABELS } from '@/types/certificate.types'

interface CertificateStatusBadgeProps {
  status: CertificateRequestStatus
  className?: string
}

const statusStyles: Record<CertificateRequestStatus, string> = {
  pending: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  approved: 'bg-blue-100 text-blue-800 border-blue-200',
  processing: 'bg-purple-100 text-purple-800 border-purple-200',
  issued: 'bg-green-100 text-green-800 border-green-200',
  rejected: 'bg-red-100 text-red-800 border-red-200',
  cancelled: 'bg-gray-100 text-gray-800 border-gray-200',
}

export function CertificateStatusBadge({ status, className = '' }: CertificateStatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${statusStyles[status]} ${className}`}
    >
      {REQUEST_STATUS_LABELS[status]}
    </span>
  )
}
