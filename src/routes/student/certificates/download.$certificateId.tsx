/**
 * Student Certificate Download/View Page
 *
 * View and download issued certificate
 */

import { intlLocale } from '@/lib/locale'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { StudentLayout } from '../../../components/layouts/StudentLayout'
import {
  useCertificateDetail,
  useDownloadCertificate,
} from '../../../hooks/useCertificates'
import { CertificateViewer } from '../../../components/certificates'
import { ArrowLeft, Download, Loader2, Award, Share2 } from 'lucide-react'
import { toast } from 'sonner'

export const Route = createFileRoute('/student/certificates/download/$certificateId')({
  component: CertificateDownload,
})

function CertificateDownload() {
  const { certificateId } = Route.useParams()
  const navigate = useNavigate()
  const { data: certificate, isLoading } = useCertificateDetail(certificateId)
  const downloadMutation = useDownloadCertificate()
  const [viewerOpen, setViewerOpen] = useState(false)

  const handleDownload = async () => {
    try {
      await downloadMutation.mutateAsync(certificateId)
      toast.success('Certificate downloaded successfully')
    } catch (error) {
      toast.error('Failed to download certificate')
      console.error('Download error:', error)
    }
  }

  const handleShare = () => {
    if (certificate?.verification_url) {
      navigator.clipboard.writeText(certificate.verification_url)
      toast.success('Verification link copied to clipboard')
    }
  }

  if (isLoading) {
    return (
      <StudentLayout>
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </StudentLayout>
    )
  }

  if (!certificate) {
    return (
      <StudentLayout>
        <div className="max-w-4xl mx-auto">
          <div className="bg-white rounded-lg border border-border p-12 text-center">
            <Award className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-foreground mb-2">Certificate Not Found</h3>
            <button
              onClick={() => navigate({ to: '/student/certificates/my-requests' })}
              className="mt-4 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors"
            >
              Back to My Requests
            </button>
          </div>
        </div>
      </StudentLayout>
    )
  }

  return (
    <StudentLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Back Button */}
        <button
          onClick={() => navigate({ to: '/student/certificates/my-requests' })}
          className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
          Back to My Requests
        </button>

        {/* Header Card */}
        <div className="bg-white rounded-lg border border-border p-6">
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-2xl font-bold text-foreground mb-2">
                {certificate.certificate_type_display}
              </h1>
              <p className="text-sm text-muted-foreground">
                Certificate #{certificate.certificate_number}
              </p>
            </div>
            <Award className="w-8 h-8 text-primary" />
          </div>

          <div className="mt-4 flex items-center gap-3">
            <button
              onClick={() => setViewerOpen(true)}
              className="flex items-center gap-2 px-6 py-2.5 bg-primary text-primary-foreground font-medium rounded-lg hover:bg-primary/90 transition-colors"
            >
              <Award className="w-5 h-5" />
              View Certificate
            </button>
            <button
              onClick={handleDownload}
              disabled={downloadMutation.isPending}
              className="flex items-center gap-2 px-6 py-2.5 border border-border rounded-lg hover:bg-muted transition-colors font-medium disabled:opacity-50"
            >
              {downloadMutation.isPending ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Downloading...
                </>
              ) : (
                <>
                  <Download className="w-5 h-5" />
                  Download
                </>
              )}
            </button>
            <button
              onClick={handleShare}
              className="flex items-center gap-2 px-6 py-2.5 border border-border rounded-lg hover:bg-muted transition-colors font-medium"
            >
              <Share2 className="w-5 h-5" />
              Share Link
            </button>
          </div>
        </div>

        {/* Certificate Info */}
        <div className="bg-white rounded-lg border border-border p-6">
          <h2 className="text-lg font-bold text-foreground mb-4">Certificate Information</h2>

          <div className="grid md:grid-cols-2 gap-6">
            <div className="space-y-3">
              <div>
                <p className="text-sm text-muted-foreground">Student Name</p>
                <p className="font-medium text-foreground">{certificate.student_name}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Admission Number</p>
                <p className="font-medium text-foreground">{certificate.student_admission_number}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Certificate Type</p>
                <p className="font-medium text-foreground">{certificate.certificate_type_display}</p>
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <p className="text-sm text-muted-foreground">Issued Date</p>
                <p className="font-medium text-foreground">
                  {new Date(certificate.issued_date).toLocaleDateString(intlLocale(), {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                  })}
                </p>
              </div>
              {certificate.valid_until && (
                <div>
                  <p className="text-sm text-muted-foreground">Valid Until</p>
                  <p className={`font-medium ${certificate.is_expired ? 'text-red-600' : 'text-foreground'}`}>
                    {new Date(certificate.valid_until).toLocaleDateString(intlLocale(), {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                    })}
                  </p>
                </div>
              )}
              <div>
                <p className="text-sm text-muted-foreground">Status</p>
                <p className={`font-medium ${certificate.is_valid ? 'text-green-600' : 'text-red-600'}`}>
                  {certificate.is_valid ? 'Valid' : certificate.is_expired ? 'Expired' : 'Invalid'}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Verification Info */}
        {certificate.qr_code_image && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
            <h3 className="text-sm font-semibold text-blue-900 mb-2">Verification</h3>
            <p className="text-sm text-blue-800 mb-3">
              This certificate includes a QR code for verification. Anyone can scan it to verify authenticity.
            </p>
            <div className="flex items-center justify-center">
              <img
                src={`data:image/png;base64,${certificate.qr_code_image}`}
                alt="QR Code"
                className="w-32 h-32 border-4 border-white rounded-lg shadow-sm"
              />
            </div>
          </div>
        )}

        {/* Certificate Viewer Modal */}
        <CertificateViewer
          certificate={certificate}
          isOpen={viewerOpen}
          onClose={() => setViewerOpen(false)}
          onDownload={handleDownload}
        />
      </div>
    </StudentLayout>
  )
}
