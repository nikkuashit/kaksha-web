/**
 * Certificate Card Component
 *
 * Preview card for issued certificates
 */

import { type CertificateListItem } from '@/types/certificate.types'
import { Download, ExternalLink, Award, Calendar, CheckCircle, XCircle, Ban } from 'lucide-react'
import { format } from 'date-fns'

interface CertificateCardProps {
  /** A list row (a full Certificate is also accepted). */
  certificate: CertificateListItem
  onDownload?: (certificate: CertificateListItem) => void
  onView?: (certificate: CertificateListItem) => void
  /** Shown for valid certificates only. */
  onRevoke?: (certificate: CertificateListItem) => void
}

export function CertificateCard({ certificate, onDownload, onView, onRevoke }: CertificateCardProps) {
  const isExpired = certificate.is_expired
  // List rows carry `is_valid` (and revoked_at/revocation_reason); an invalid, non-expired
  // certificate has been revoked.
  const isRevoked = !!certificate.revoked_at || (!certificate.is_valid && !isExpired)
  const isInvalid = isExpired || isRevoked

  return (
    <div className={`bg-white rounded-lg border ${isInvalid ? 'border-red-200' : 'border-border'} p-6 hover:shadow-md transition-shadow`}>
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className={`w-12 h-12 ${isInvalid ? 'bg-red-100' : 'bg-primary/10'} rounded-lg flex items-center justify-center`}>
            <Award className={`w-6 h-6 ${isInvalid ? 'text-red-600' : 'text-primary'}`} />
          </div>
          <div>
            <h3 className="font-semibold text-foreground">{certificate.certificate_type_display}</h3>
            <p className="text-sm text-muted-foreground">#{certificate.certificate_number}</p>
          </div>
        </div>
        {isInvalid ? (
          <XCircle className="w-5 h-5 text-red-500" />
        ) : (
          <CheckCircle className="w-5 h-5 text-green-500" />
        )}
      </div>

      <div className="space-y-2 mb-4">
        <div className="flex items-center gap-2 text-sm">
          <span className="text-muted-foreground">Student:</span>
          <span className="font-medium text-foreground">{certificate.student_name}</span>
        </div>
        <div className="flex items-center gap-2 text-sm">
          <Calendar className="w-4 h-4 text-muted-foreground" />
          <span className="text-muted-foreground">Issued:</span>
          <span className="text-foreground">{format(new Date(certificate.issued_date), 'MMM dd, yyyy')}</span>
        </div>
        {certificate.valid_until && (
          <div className="flex items-center gap-2 text-sm">
            <Calendar className="w-4 h-4 text-muted-foreground" />
            <span className="text-muted-foreground">Valid Until:</span>
            <span className={isExpired ? 'text-red-600 font-medium' : 'text-foreground'}>
              {format(new Date(certificate.valid_until), 'MMM dd, yyyy')}
            </span>
          </div>
        )}
        {isRevoked && (
          <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded">
            <p className="text-xs text-red-800">
              <span className="font-semibold">Revoked:</span> {certificate.revocation_reason ?? ''}
            </p>
          </div>
        )}
      </div>

      <div className="flex items-center gap-2 pt-4 border-t border-border">
        {onView && (
          <button
            onClick={() => onView(certificate)}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-2 border border-border rounded-lg hover:bg-muted transition-colors text-sm font-medium"
          >
            <ExternalLink className="w-4 h-4" />
            View
          </button>
        )}
        {onDownload && !isInvalid && (
          <button
            onClick={() => onDownload(certificate)}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors text-sm font-medium"
          >
            <Download className="w-4 h-4" />
            Download
          </button>
        )}
        {onRevoke && !isInvalid && (
          <button
            onClick={() => onRevoke(certificate)}
            className="flex items-center justify-center gap-2 px-4 py-2 border border-red-200 text-red-700 rounded-lg hover:bg-red-50 transition-colors text-sm font-medium"
          >
            <Ban className="w-4 h-4" />
            Revoke
          </button>
        )}
      </div>

      {certificate.verification_count > 0 && (
        <div className="mt-3 text-xs text-muted-foreground text-center">
          Verified {certificate.verification_count} time{certificate.verification_count !== 1 ? 's' : ''}
        </div>
      )}
    </div>
  )
}
