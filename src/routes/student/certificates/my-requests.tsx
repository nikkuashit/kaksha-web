/**
 * Student My Certificate Requests Page
 *
 * View all certificate requests made by the student
 */

import { createFileRoute, Link } from '@tanstack/react-router'
import { useState } from 'react'
import { StudentLayout } from '../../../components/layouts/StudentLayout'
import { useMyRequests } from '../../../hooks/useCertificates'
import { CertificateStatusBadge } from '../../../components/certificates'
import { Plus, Loader2, FileText, Calendar, Filter } from 'lucide-react'
import { format } from 'date-fns'
import { type CertificateRequestStatus } from '@/types/certificate.types'

export const Route = createFileRoute('/student/certificates/my-requests')({
  component: MyRequests,
})

function MyRequests() {
  const [statusFilter, setStatusFilter] = useState<CertificateRequestStatus | ''>('')

  const { data: requests, isLoading } = useMyRequests(statusFilter || undefined)

  return (
    <StudentLayout>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">My Certificate Requests</h1>
            <p className="text-muted-foreground">Track the status of your certificate requests</p>
          </div>
          <Link
            to="/student/certificates/request"
            className="flex items-center gap-2 px-4 py-2.5 bg-primary text-primary-foreground font-medium rounded-lg hover:bg-primary/90 transition-colors"
          >
            <Plus className="w-5 h-5" />
            New Request
          </Link>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg border border-border p-4">
          <div className="relative max-w-xs">
            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as CertificateRequestStatus | '')}
              className="w-full pl-10 pr-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50 appearance-none"
            >
              <option value="">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="processing">Processing</option>
              <option value="issued">Issued</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>
        </div>

        {/* Loading State */}
        {isLoading && (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        )}

        {/* Empty State */}
        {!isLoading && (!requests || requests.length === 0) && (
          <div className="bg-white rounded-lg border border-border p-12 text-center">
            <FileText className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-foreground mb-2">No Requests Found</h3>
            <p className="text-muted-foreground mb-4">
              {statusFilter
                ? 'No requests match the selected filter'
                : "You haven't submitted any certificate requests yet"}
            </p>
            <Link
              to="/student/certificates/request"
              className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground font-medium rounded-lg hover:bg-primary/90 transition-colors"
            >
              <Plus className="w-5 h-5" />
              Request Certificate
            </Link>
          </div>
        )}

        {/* Requests List */}
        {!isLoading && requests && requests.length > 0 && (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {requests.map((request) => (
              <div
                key={request.id}
                className="bg-white rounded-lg border border-border p-6 hover:shadow-md transition-shadow"
              >
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="font-semibold text-foreground mb-1">
                      {request.certificate_type_display}
                    </h3>
                    <CertificateStatusBadge status={request.status} />
                  </div>
                  <FileText className="w-6 h-6 text-primary" />
                </div>

                <div className="space-y-2 mb-4">
                  <div className="flex items-center gap-2 text-sm">
                    <Calendar className="w-4 h-4 text-muted-foreground" />
                    <span className="text-muted-foreground">Requested:</span>
                    <span className="text-foreground">
                      {format(new Date(request.requested_at), 'MMM dd, yyyy')}
                    </span>
                  </div>

                  <div className="text-sm">
                    <span className="text-muted-foreground">Purpose:</span>
                    <p className="text-foreground mt-1 line-clamp-2">{request.purpose}</p>
                  </div>
                </div>

                {request.status === 'issued' && request.id && (
                  <Link
                    to="/student/certificates/download/$certificateId"
                    params={{ certificateId: request.id }}
                    className="block w-full text-center px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors text-sm font-medium"
                  >
                    View Certificate
                  </Link>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </StudentLayout>
  )
}
