/**
 * Certificate Viewer Component
 *
 * Displays certificate content with QR code
 */

import { type Certificate } from '@/types/certificate.types'
import { X, Download, ExternalLink, Award } from 'lucide-react'
import { format } from 'date-fns'
import DOMPurify from 'dompurify'

interface CertificateViewerProps {
  certificate: Certificate
  isOpen: boolean
  onClose: () => void
  onDownload?: () => void
}

export function CertificateViewer({ certificate, isOpen, onClose, onDownload }: CertificateViewerProps) {
  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90dvh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-border sticky top-0 bg-white z-10">
          <div className="flex items-center gap-3">
            <Award className="w-6 h-6 text-primary" />
            <div>
              <h2 className="text-xl font-bold text-foreground">{certificate.certificate_type_display}</h2>
              <p className="text-sm text-muted-foreground">Certificate #{certificate.certificate_number}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {onDownload && (
              <button
                onClick={onDownload}
                className="p-2 hover:bg-muted rounded-lg transition-colors"
                title="Download Certificate"
              >
                <Download className="w-5 h-5 text-muted-foreground" />
              </button>
            )}
            <button
              onClick={onClose}
              className="p-2 hover:bg-muted rounded-lg transition-colors"
              title="Close"
            >
              <X className="w-5 h-5 text-muted-foreground" />
            </button>
          </div>
        </div>

        {/* Certificate Content */}
        <div className="p-8">
          {/* Rendered Content */}
          <div
            className="border border-border rounded-lg p-8 mb-6 bg-white shadow-sm"
            dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(certificate.rendered_content ?? '') }}
          />

          {/* QR Code and Details */}
          <div className="grid md:grid-cols-2 gap-6">
            {/* QR Code */}
            {certificate.qr_code_image && (
              <div className="flex flex-col items-center justify-center p-6 border border-border rounded-lg bg-gray-50">
                <h3 className="text-sm font-semibold text-foreground mb-3">Scan to Verify</h3>
                <img
                  src={`data:image/png;base64,${certificate.qr_code_image}`}
                  alt="QR Code"
                  className="w-48 h-48 border-4 border-white rounded-lg shadow-sm"
                />
                <a
                  href={certificate.verification_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 text-xs text-primary hover:underline flex items-center gap-1"
                >
                  <ExternalLink className="w-3 h-3" />
                  Open verification link
                </a>
              </div>
            )}

            {/* Certificate Details */}
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-foreground mb-3">Certificate Details</h3>
                <dl className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">Certificate Number:</dt>
                    <dd className="font-medium text-foreground">{certificate.certificate_number}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">Verification Code:</dt>
                    <dd className="font-mono text-xs bg-gray-100 px-2 py-1 rounded">{certificate.verification_code}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">Student:</dt>
                    <dd className="font-medium text-foreground">{certificate.student_name}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">Admission Number:</dt>
                    <dd className="font-medium text-foreground">{certificate.student_admission_number}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">Issued Date:</dt>
                    <dd className="font-medium text-foreground">{format(new Date(certificate.issued_date), 'MMMM dd, yyyy')}</dd>
                  </div>
                  {certificate.valid_until && (
                    <div className="flex justify-between">
                      <dt className="text-muted-foreground">Valid Until:</dt>
                      <dd className={`font-medium ${certificate.is_expired ? 'text-red-600' : 'text-foreground'}`}>
                        {format(new Date(certificate.valid_until), 'MMMM dd, yyyy')}
                      </dd>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">Status:</dt>
                    <dd>
                      {certificate.is_valid ? (
                        <span className="text-green-600 font-medium">Valid</span>
                      ) : certificate.is_expired ? (
                        <span className="text-red-600 font-medium">Expired</span>
                      ) : certificate.revoked_at ? (
                        <span className="text-red-600 font-medium">Revoked</span>
                      ) : (
                        <span className="text-gray-600 font-medium">Invalid</span>
                      )}
                    </dd>
                  </div>
                  {certificate.issued_by_name && (
                    <div className="flex justify-between">
                      <dt className="text-muted-foreground">Issued By:</dt>
                      <dd className="font-medium text-foreground">{certificate.issued_by_name}</dd>
                    </div>
                  )}
                </dl>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
