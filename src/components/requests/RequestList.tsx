/**
 * Request List Component
 *
 * Displays a list of requests with filtering and sorting capabilities.
 */

import { intlLocale } from '@/lib/locale'
import { useState, useEffect } from 'react'
import {
  FileText,
  Plus,
  Search,
  RefreshCw,
  ChevronRight,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
} from 'lucide-react'
import { workflowApi } from '../../services/api/workflowApi'
import type { Request, RequestStatus } from '../../types/workflow.types'

interface RequestListProps {
  onRequestClick?: (request: Request) => void
  onNewRequest?: () => void
  showActions?: boolean
  filterByStatus?: RequestStatus
  title?: string
}

const STATUS_CONFIG: Record<string, { color: string; bg: string; icon: typeof Clock }> = {
  draft: { color: 'text-gray-600', bg: 'bg-gray-100', icon: FileText },
  submitted: { color: 'text-blue-600', bg: 'bg-blue-100', icon: Clock },
  pending_clearance: { color: 'text-purple-600', bg: 'bg-purple-100', icon: Clock },
  pending_approval: { color: 'text-amber-600', bg: 'bg-amber-100', icon: Clock },
  approved: { color: 'text-emerald-600', bg: 'bg-emerald-100', icon: CheckCircle2 },
  rejected: { color: 'text-red-600', bg: 'bg-red-100', icon: XCircle },
  cancelled: { color: 'text-gray-600', bg: 'bg-gray-100', icon: XCircle },
  completed: { color: 'text-emerald-600', bg: 'bg-emerald-100', icon: CheckCircle2 },
}

const PRIORITY_CONFIG: Record<string, { color: string; bg: string }> = {
  low: { color: 'text-gray-600', bg: 'bg-gray-100' },
  normal: { color: 'text-blue-600', bg: 'bg-blue-100' },
  high: { color: 'text-amber-600', bg: 'bg-amber-100' },
  urgent: { color: 'text-red-600', bg: 'bg-red-100' },
}

function formatDate(dateString: string | null): string {
  if (!dateString) {return '-'}
  return new Date(dateString).toLocaleDateString(intlLocale(), {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export function RequestList({
  onRequestClick,
  onNewRequest,
  showActions = true,
  filterByStatus,
  title = 'My Requests',
}: RequestListProps) {
  const [requests, setRequests] = useState<Request[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>(filterByStatus || '')

  const fetchRequests = async () => {
    try {
      setLoading(true)
      setError(null)
      const response = await workflowApi.getRequests({
        status: statusFilter || undefined,
        search: searchTerm || undefined,
      })
      setRequests(response.results || [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load requests')
      setRequests([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchRequests()
  }, [statusFilter])

  const handleSearch = () => {
    fetchRequests()
  }

  const filteredRequests = searchTerm
    ? (requests || []).filter(
        (r) =>
          r.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          r.request_number?.toLowerCase().includes(searchTerm.toLowerCase())
      )
    : (requests || [])

  return (
    <div className="bg-white rounded-lg border border-border">
      {/* Header */}
      <div className="px-6 py-4 border-b border-border">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <FileText className="w-5 h-5 text-foreground" />
            <h2 className="text-lg font-semibold text-foreground">{title}</h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => fetchRequests()}
              className="p-2 text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition-colors"
              title="Refresh"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            {showActions && onNewRequest && (
              <button
                onClick={onNewRequest}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                <Plus className="w-4 h-4" />
                New Request
              </button>
            )}
          </div>
        </div>

        {/* Search and Filters */}
        <div className="flex items-center gap-4">
          {/* Search */}
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search by title or request number..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              className="w-full pl-9 pr-4 py-2 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">All Status</option>
            <option value="draft">Draft</option>
            <option value="submitted">Submitted</option>
            <option value="pending_clearance">Pending Clearance</option>
            <option value="pending_approval">Pending Approval</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      {/* Request List */}
      <div className="divide-y divide-border">
        {error ? (
          <div className="p-8 text-center">
            <AlertCircle className="w-12 h-12 mx-auto mb-3 text-red-500" />
            <p className="text-red-500 mb-2">{error}</p>
            <button
              onClick={() => fetchRequests()}
              className="text-sm text-blue-600 hover:text-blue-700"
            >
              Try again
            </button>
          </div>
        ) : loading ? (
          <div className="p-8 text-center">
            <div className="animate-spin w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full mx-auto mb-3" />
            <p className="text-muted-foreground">Loading requests...</p>
          </div>
        ) : filteredRequests.length === 0 ? (
          <div className="p-8 text-center">
            <FileText className="w-16 h-16 mx-auto mb-4 text-muted-foreground/30" />
            <p className="text-lg font-medium text-foreground mb-1">No requests found</p>
            <p className="text-sm text-muted-foreground mb-4">
              {searchTerm || statusFilter
                ? 'Try adjusting your filters'
                : 'Create your first request to get started'}
            </p>
            {showActions && onNewRequest && (
              <button
                onClick={onNewRequest}
                className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                <Plus className="w-4 h-4" />
                Create Request
              </button>
            )}
          </div>
        ) : (
          filteredRequests.map((request) => {
            const statusConfig = STATUS_CONFIG[request.status] || STATUS_CONFIG.draft
            const priorityConfig = PRIORITY_CONFIG[request.priority] || PRIORITY_CONFIG.normal

            return (
              <button
                key={request.id}
                onClick={() => onRequestClick?.(request)}
                className="w-full px-6 py-4 text-left hover:bg-muted/50 transition-colors"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-mono text-muted-foreground">
                        {request.request_number}
                      </span>
                      <span
                        className={`px-2 py-0.5 text-xs font-medium rounded ${statusConfig.bg} ${statusConfig.color}`}
                      >
                        {request.status_display}
                      </span>
                      {request.priority !== 'normal' && (
                        <span
                          className={`px-2 py-0.5 text-xs font-medium rounded ${priorityConfig.bg} ${priorityConfig.color}`}
                        >
                          {request.priority}
                        </span>
                      )}
                      {request.is_bypassed && (
                        <span className="px-2 py-0.5 text-xs font-medium rounded bg-purple-100 text-purple-700">
                          Bypassed
                        </span>
                      )}
                    </div>
                    <h3 className="font-medium text-foreground line-clamp-1">{request.title}</h3>
                    <div className="flex items-center gap-3 mt-1 text-sm text-muted-foreground">
                      <span>{request.request_type_name}</span>
                      <span>|</span>
                      <span>Created {formatDate(request.created_at)}</span>
                      {request.student_names && (
                        <>
                          <span>|</span>
                          <span>For: {request.student_names}</span>
                        </>
                      )}
                    </div>
                  </div>
                  <ChevronRight className="w-5 h-5 text-muted-foreground shrink-0" />
                </div>
              </button>
            )
          })
        )}
      </div>

      {/* Footer */}
      {filteredRequests.length > 0 && (
        <div className="px-6 py-3 border-t border-border bg-muted/30">
          <p className="text-sm text-muted-foreground text-center">
            Showing {filteredRequests.length} request{filteredRequests.length !== 1 ? 's' : ''}
          </p>
        </div>
      )}
    </div>
  )
}

export default RequestList
