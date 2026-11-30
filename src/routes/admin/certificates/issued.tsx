/**
 * Admin Issued Certificates List
 *
 * View all issued certificates with download and revoke options
 */

import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { AdminLayout } from '../../../components/layouts/AdminLayout'
import {
  useCertificatesQuery,
  useDownloadCertificate,
  useRevokeCertificate,
} from '../../../hooks/useCertificates'
import { CertificateCard, CertificateViewer } from '../../../components/certificates'
import { Search, Filter, Loader2, Award, AlertCircle } from 'lucide-react'
import { toast } from 'sonner'
import { type Certificate } from '@/types/certificate.types'

export const Route = createFileRoute('/admin/certificates/issued')({
  component: IssuedCertificates,
})

function IssuedCertificates() {
  const [search, setSearch] = useState('')
  const [validFilter, setValidFilter] = useState<boolean | ''>('')
  const [selectedCertificate, setSelectedCertificate] = useState<Certificate | null>(null)
  const [viewerOpen, setViewerOpen] = useState(false)

  const { data, isLoading } = useCertificatesQuery({
    search: search || undefined,
    is_valid: validFilter === '' ? undefined : validFilter,
  })

  const downloadMutation = useDownloadCertificate()
  const revokeMutation = useRevokeCertificate()

  const certificates = data?.results ?? []

  const handleDownload = async (certificate: Certificate) => {
    try {
      await downloadMutation.mutateAsync(certificate.id)
      toast.success('Certificate downloaded successfully')
    } catch (error) {
      toast.error('Failed to download certificate')
      console.error('Download error:', error)
    }
  }

  const handleView = (certificate: Certificate) => {
    setSelectedCertificate(certificate)
    setViewerOpen(true)
  }

  const handleRevoke = async (certificate: Certificate) => {
    const reason = prompt('Enter revocation reason:')
    if (!reason) return

    try {
      await revokeMutation.mutateAsync({
        id: certificate.id,
        data: { reason },
      })
      toast.success('Certificate revoked successfully')
    } catch (error) {
      toast.error('Failed to revoke certificate')
      console.error('Revoke error:', error)
    }
  }

  return (
    <AdminLayout>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-foreground mb-2">Issued Certificates</h1>
          <p className="text-muted-foreground">View and manage all issued certificates</p>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg border border-border p-4">
          <div className="grid md:grid-cols-2 gap-4">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by student name, certificate number..."
                className="w-full pl-10 pr-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
            </div>

            {/* Valid Filter */}
            <div className="relative">
              <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <select
                value={validFilter === '' ? '' : validFilter.toString()}
                onChange={(e) => {
                  const value = e.target.value
                  setValidFilter(value === '' ? '' : value === 'true')
                }}
                className="w-full pl-10 pr-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50 appearance-none"
              >
                <option value="">All Certificates</option>
                <option value="true">Valid Only</option>
                <option value="false">Invalid/Revoked</option>
              </select>
            </div>
          </div>
        </div>

        {/* Loading State */}
        {isLoading && (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        )}

        {/* Empty State */}
        {!isLoading && certificates.length === 0 && (
          <div className="bg-white rounded-lg border border-border p-12 text-center">
            <Award className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-foreground mb-2">No Certificates Found</h3>
            <p className="text-muted-foreground">
              {search || validFilter !== ''
                ? 'Try adjusting your filters'
                : 'No certificates have been issued yet'}
            </p>
          </div>
        )}

        {/* Certificates Grid */}
        {!isLoading && certificates.length > 0 && (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {certificates.map((certificate) => (
              <CertificateCard
                key={certificate.id}
                certificate={certificate}
                onDownload={handleDownload}
                onView={handleView}
              />
            ))}
          </div>
        )}

        {/* Pagination Info */}
        {!isLoading && data && data.count > 0 && (
          <div className="text-center text-sm text-muted-foreground">
            Showing {certificates.length} of {data.count} certificates
          </div>
        )}

        {/* Certificate Viewer Modal */}
        {selectedCertificate && (
          <CertificateViewer
            certificate={selectedCertificate}
            isOpen={viewerOpen}
            onClose={() => {
              setViewerOpen(false)
              setSelectedCertificate(null)
            }}
            onDownload={() => handleDownload(selectedCertificate)}
          />
        )}
      </div>
    </AdminLayout>
  )
}
