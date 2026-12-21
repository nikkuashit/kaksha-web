/**
 * Admin Leave Approvals Page
 * Dashboard for viewing and managing all leave requests and approvals
 */

import { intlLocale } from '@/lib/locale'
import { createFileRoute } from '@tanstack/react-router'
import { useState, useEffect, useCallback } from 'react'
import { AdminLayout } from '../../components/layouts/AdminLayout'
import {
  RefreshCw,
  Search,
  CalendarCheck,
  Clock,
  CheckCircle2,
  XCircle,
  Eye,
  X,
  ChevronDown,
  AlertCircle,
  FileText,
} from 'lucide-react'
import { toast } from 'sonner'
import { useConfirm } from '@/components/ui/confirm-dialog'
import { ErrorState } from '@/components/ui/error-state'
import { EmptyState } from '@/components/ui/empty-state'
import { TableSkeleton } from '@/components/ui/loading-skeleton'
import { getApiErrorMessage } from '../../services/api/hrApi'
import type {
  LeaveRequest,
  LeaveRequestDetail,
  LeaveRequestStatus,
  LeaveType,
} from '../../types/hr.types'
import { leaveRequestApi, leaveTypeApi } from '../../services/api/hrApi'

export const Route = createFileRoute('/admin/leave-approvals')({
  component: LeaveApprovalsManager,
})

const STATUS_CONFIG: Record<LeaveRequestStatus, { label: string; color: string; icon: typeof Clock }> = {
  draft: { label: 'Draft', color: 'bg-gray-100 text-gray-700', icon: FileText },
  pending: { label: 'Pending', color: 'bg-yellow-100 text-yellow-700', icon: Clock },
  approved: { label: 'Approved', color: 'bg-green-100 text-green-700', icon: CheckCircle2 },
  rejected: { label: 'Rejected', color: 'bg-red-100 text-red-700', icon: XCircle },
  cancelled: { label: 'Cancelled', color: 'bg-gray-100 text-gray-600', icon: XCircle },
  partially_approved: { label: 'Partially Approved', color: 'bg-blue-100 text-blue-700', icon: AlertCircle },
}

function LeaveApprovalsManager() {
  // Data state
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([])
  const [leaveTypes, setLeaveTypes] = useState<LeaveType[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const { confirmWithReason, dialog: confirmDialog } = useConfirm()

  // Filters
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<LeaveRequestStatus | ''>('pending')
  const [leaveTypeFilter, setLeaveTypeFilter] = useState('')
  const [dateRange, setDateRange] = useState<{ start: string; end: string }>({
    start: '',
    end: '',
  })

  // Modal states
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false)
  const [selectedRequest, setSelectedRequest] = useState<LeaveRequestDetail | null>(null)
  const [isLoadingDetail, setIsLoadingDetail] = useState(false)

  // Action states
  const [isProcessing, setIsProcessing] = useState(false)
  const [actionComments, setActionComments] = useState('')

  // Fetch data
  const fetchData = useCallback(async () => {
    setIsLoading(true)
    setLoadError(false)
    try {
      const params: {
        status?: string
        start_date?: string
        end_date?: string
      } = {}

      if (statusFilter) {params.status = statusFilter}
      if (dateRange.start) {params.start_date = dateRange.start}
      if (dateRange.end) {params.end_date = dateRange.end}

      const [requestsData, typesData] = await Promise.all([
        leaveRequestApi.getAll(params),
        leaveTypeApi.getAll({ is_active: true }),
      ])
      // Handle both array and paginated response formats
      const requestsArray = Array.isArray(requestsData) ? requestsData : (requestsData as unknown as { results: LeaveRequest[] }).results || []
      const typesArray = Array.isArray(typesData) ? typesData : (typesData as unknown as { results: LeaveType[] }).results || []
      setLeaveRequests(requestsArray)
      setLeaveTypes(typesArray)
    } catch (error) {
      console.error('Failed to fetch data:', error)
      setLoadError(true)
      setLeaveRequests([])
    } finally {
      setIsLoading(false)
    }
  }, [statusFilter, dateRange])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  // Handlers
  const openDetailModal = async (request: LeaveRequest) => {
    setIsDetailModalOpen(true)
    setIsLoadingDetail(true)
    setActionComments('')
    try {
      const detail = await leaveRequestApi.getById(request.id)
      setSelectedRequest(detail)
    } catch (error) {
      console.error('Failed to fetch request details:', error)
      toast.error('Failed to load request details')
      setIsDetailModalOpen(false)
    } finally {
      setIsLoadingDetail(false)
    }
  }

  const handleProcess = async (action: 'approve' | 'reject') => {
    if (!selectedRequest) {return}

    let comments = actionComments
    if (action === 'reject') {
      const reason = await confirmWithReason({
        title: `Reject leave request from ${selectedRequest.employee_name}?`,
        description: 'The employee will be told their request was rejected, along with the reason you give here.',
        reasonLabel: 'Reason for rejection',
        confirmLabel: 'Reject request',
        destructive: true,
      })
      if (reason === null) {return}
      comments = reason
    }

    setIsProcessing(true)
    try {
      await leaveRequestApi.process(selectedRequest.id, {
        action,
        comments,
      })
      toast.success(`Leave request ${action === 'approve' ? 'approved' : 'rejected'} successfully`)
      setIsDetailModalOpen(false)
      setSelectedRequest(null)
      fetchData()
    } catch (error) {
      console.error('Failed to process request:', error)
      toast.error(getApiErrorMessage(error, `Failed to ${action} leave request`))
    } finally {
      setIsProcessing(false)
    }
  }

  // Filter requests
  const filteredRequests = leaveRequests.filter(request => {
    if (search) {
      const searchLower = search.toLowerCase()
      if (!request.employee_name.toLowerCase().includes(searchLower) &&
          !request.employee_code.toLowerCase().includes(searchLower)) {
        return false
      }
    }
    if (leaveTypeFilter && request.leave_type !== leaveTypeFilter) {
      return false
    }
    return true
  })

  // Stats
  const stats = {
    total: leaveRequests.length,
    pending: leaveRequests.filter(r => r.status === 'pending').length,
    approved: leaveRequests.filter(r => r.status === 'approved').length,
    rejected: leaveRequests.filter(r => r.status === 'rejected').length,
  }

  // Format date
  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString(intlLocale(), {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })
  }

  return (
    <AdminLayout>
      {confirmDialog}
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Leave Approvals</h1>
            <p className="text-sm sm:text-base text-muted-foreground mt-1">
              View and manage all leave requests across the organization
            </p>
          </div>
          <button
            onClick={fetchData}
            disabled={isLoading}
            className="inline-flex items-center gap-2 px-4 py-2 border border-border rounded-lg hover:bg-muted transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white rounded-lg border border-border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary/10 rounded-lg">
                <CalendarCheck className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.total}</p>
                <p className="text-sm text-muted-foreground">Total Requests</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg border border-border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-yellow-100 rounded-lg">
                <Clock className="w-5 h-5 text-yellow-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.pending}</p>
                <p className="text-sm text-muted-foreground">Pending</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg border border-border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-100 rounded-lg">
                <CheckCircle2 className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.approved}</p>
                <p className="text-sm text-muted-foreground">Approved</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg border border-border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-red-100 rounded-lg">
                <XCircle className="w-5 h-5 text-red-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.rejected}</p>
                <p className="text-sm text-muted-foreground">Rejected</p>
              </div>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg border border-border p-4">
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search by employee name or code..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as LeaveRequestStatus | '')}
              className="px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            >
              <option value="">All Statuses</option>
              {Object.entries(STATUS_CONFIG).map(([value, config]) => (
                <option key={value} value={value}>
                  {config.label}
                </option>
              ))}
            </select>
            <select
              value={leaveTypeFilter}
              onChange={(e) => setLeaveTypeFilter(e.target.value)}
              className="px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            >
              <option value="">All Leave Types</option>
              {leaveTypes.map((type) => (
                <option key={type.id} value={type.id}>
                  {type.name}
                </option>
              ))}
            </select>
            <div className="flex gap-2">
              <input
                type="date"
                value={dateRange.start}
                onChange={(e) => setDateRange({ ...dateRange, start: e.target.value })}
                className="px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                placeholder="From"
              />
              <input
                type="date"
                value={dateRange.end}
                onChange={(e) => setDateRange({ ...dateRange, end: e.target.value })}
                className="px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                placeholder="To"
              />
            </div>
          </div>
        </div>

        {/* Requests Table */}
        <div className="bg-white rounded-lg border border-border overflow-hidden">
          {isLoading ? (
            <div className="p-4">
              <TableSkeleton rows={5} columns={5} />
            </div>
          ) : loadError ? (
            <ErrorState title="Could not load leave requests" onRetry={fetchData} />
          ) : filteredRequests.length === 0 ? (
            <EmptyState
              icon={CalendarCheck}
              title={statusFilter === 'pending' ? 'No pending leave requests' : 'No leave requests found'}
              description={statusFilter ? 'You are viewing a filtered list. Show all requests to see everything.' : undefined}
              action={
                statusFilter ? (
                  <button
                    type="button"
                    onClick={() => setStatusFilter('')}
                    className="px-4 py-2 text-sm font-medium border border-border rounded-lg hover:bg-muted"
                  >
                    Show all requests
                  </button>
                ) : undefined
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-muted/50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      Employee
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      Leave Type
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      Duration
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      Days
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      Current Approver
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredRequests.map((request) => {
                    const statusConfig = STATUS_CONFIG[request.status]
                    const StatusIcon = statusConfig.icon
                    return (
                      <tr key={request.id} className="hover:bg-muted/30 transition-colors">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                              <span className="text-sm font-medium text-primary">
                                {request.employee_name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                              </span>
                            </div>
                            <div>
                              <p className="font-medium text-foreground">{request.employee_name}</p>
                              <p className="text-sm text-muted-foreground">{request.employee_code}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <div
                              className="w-3 h-3 rounded-full flex-shrink-0"
                              style={{ backgroundColor: request.leave_type_color }}
                            />
                            <span className="text-sm">{request.leave_type_name}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="text-sm">
                            <p>{formatDate(request.start_date)}</p>
                            {request.start_date !== request.end_date && (
                              <p className="text-muted-foreground">to {formatDate(request.end_date)}</p>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span className="font-medium">{request.total_days}</span>
                          <span className="text-sm text-muted-foreground"> day{request.total_days !== 1 ? 's' : ''}</span>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded ${statusConfig.color}`}>
                            <StatusIcon className="w-3 h-3" />
                            {statusConfig.label}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <p className="text-sm">{request.current_approver_name || '-'}</p>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            onClick={() => openDetailModal(request)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-sm border border-border rounded-lg hover:bg-muted transition-colors"
                          >
                            <Eye className="w-4 h-4" />
                            View
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Detail Modal */}
      {isDetailModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => setIsDetailModalOpen(false)}
          />
          <div className="relative bg-white rounded-lg shadow-lg w-full max-w-3xl max-h-[90dvh] overflow-y-auto m-4">
            <div className="sticky top-0 bg-white border-b border-border px-6 py-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">Leave Request Details</h2>
              <button
                onClick={() => setIsDetailModalOpen(false)}
                className="p-2 hover:bg-muted rounded-lg transition-colors"
                aria-label="Close leave request details"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {isLoadingDetail ? (
              <div className="p-8 text-center">
                <RefreshCw className="w-8 h-8 animate-spin mx-auto text-muted-foreground" />
                <p className="mt-2 text-muted-foreground">Loading details...</p>
              </div>
            ) : selectedRequest ? (
              <div className="p-6 space-y-6">
                {/* Employee Info */}
                <div className="flex items-start gap-4 p-4 bg-muted/50 rounded-lg">
                  <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <span className="text-lg font-medium text-primary">
                      {selectedRequest.employee_name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                    </span>
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-lg">{selectedRequest.employee_name}</p>
                    <p className="text-sm text-muted-foreground">{selectedRequest.employee_code}</p>
                    <div className="flex gap-4 mt-2 text-sm">
                      <span>{selectedRequest.department_name}</span>
                      <span>•</span>
                      <span>{selectedRequest.designation_name}</span>
                    </div>
                  </div>
                  <span className={`px-3 py-1.5 text-sm font-medium rounded ${STATUS_CONFIG[selectedRequest.status].color}`}>
                    {STATUS_CONFIG[selectedRequest.status].label}
                  </span>
                </div>

                {/* Leave Details */}
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-3">
                    <div>
                      <p className="text-sm text-muted-foreground">Leave Type</p>
                      <div className="flex items-center gap-2 mt-1">
                        <div
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: selectedRequest.leave_type_color }}
                        />
                        <span className="font-medium">{selectedRequest.leave_type_name}</span>
                      </div>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Duration</p>
                      <p className="font-medium mt-1">
                        {formatDate(selectedRequest.start_date)}
                        {selectedRequest.start_date !== selectedRequest.end_date && (
                          <> to {formatDate(selectedRequest.end_date)}</>
                        )}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {selectedRequest.total_days} day{selectedRequest.total_days !== 1 ? 's' : ''}
                        {selectedRequest.start_duration_type !== 'full_day' && ` (${selectedRequest.start_duration_type.replace('_', ' ')})`}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Submitted On</p>
                      <p className="font-medium mt-1">
                        {selectedRequest.submitted_at ? formatDate(selectedRequest.submitted_at) : 'Not submitted'}
                      </p>
                    </div>
                  </div>
                  <div className="space-y-3">
                    <div>
                      <p className="text-sm text-muted-foreground">Reason</p>
                      <p className="mt-1">{selectedRequest.reason || 'No reason provided'}</p>
                    </div>
                    {selectedRequest.contact_during_leave && (
                      <div>
                        <p className="text-sm text-muted-foreground">Contact During Leave</p>
                        <p className="mt-1">{selectedRequest.contact_during_leave}</p>
                      </div>
                    )}
                    {selectedRequest.document && (
                      <div>
                        <p className="text-sm text-muted-foreground">Supporting Document</p>
                        <a
                          href={selectedRequest.document}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-primary hover:underline mt-1"
                        >
                          <FileText className="w-4 h-4" />
                          View Document
                        </a>
                      </div>
                    )}
                  </div>
                </div>

                {/* Approval Timeline */}
                <div>
                  <h4 className="font-medium mb-3">Approval Timeline</h4>
                  <div className="space-y-3">
                    {selectedRequest.approvals.length === 0 ? (
                      <p className="text-sm text-muted-foreground">No approvals yet</p>
                    ) : (
                      selectedRequest.approvals.map((approval) => (
                        <div
                          key={approval.id}
                          className="flex items-start gap-3 p-3 bg-muted/30 rounded-lg"
                        >
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                            approval.status === 'approved' ? 'bg-green-100' :
                            approval.status === 'rejected' ? 'bg-red-100' :
                            approval.status === 'pending' ? 'bg-yellow-100' :
                            'bg-gray-100'
                          }`}>
                            {approval.status === 'approved' ? (
                              <CheckCircle2 className="w-4 h-4 text-green-600" />
                            ) : approval.status === 'rejected' ? (
                              <XCircle className="w-4 h-4 text-red-600" />
                            ) : approval.status === 'pending' ? (
                              <Clock className="w-4 h-4 text-yellow-600" />
                            ) : (
                              <ChevronDown className="w-4 h-4 text-gray-600" />
                            )}
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <span className="font-medium">{approval.approver_name}</span>
                              {approval.approver_designation && (
                                <span className="text-sm text-muted-foreground">
                                  ({approval.approver_designation})
                                </span>
                              )}
                            </div>
                            <p className="text-sm text-muted-foreground capitalize">{approval.status}</p>
                            {approval.comments && (
                              <p className="text-sm mt-1 p-2 bg-white rounded">
                                "{approval.comments}"
                              </p>
                            )}
                            {approval.acted_at && (
                              <p className="text-xs text-muted-foreground mt-1">
                                {formatDate(approval.acted_at)}
                              </p>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Actions (only show if pending) */}
                {selectedRequest.status === 'pending' && (
                  <div className="border-t border-border pt-4">
                    <h4 className="font-medium mb-3">Take Action</h4>
                    <div className="space-y-3">
                      <div>
                        <label className="block text-sm font-medium mb-1">Comments (Optional)</label>
                        <textarea
                          value={actionComments}
                          onChange={(e) => setActionComments(e.target.value)}
                          placeholder="Add comments for the employee..."
                          rows={3}
                          className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary resize-none"
                        />
                      </div>
                      <div className="flex gap-3">
                        <button
                          onClick={() => handleProcess('approve')}
                          disabled={isProcessing}
                          className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          {isProcessing ? 'Processing...' : 'Approve'}
                        </button>
                        <button
                          onClick={() => handleProcess('reject')}
                          disabled={isProcessing}
                          className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50"
                        >
                          <XCircle className="w-4 h-4" />
                          {isProcessing ? 'Processing...' : 'Reject'}
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : null}
          </div>
        </div>
      )}
    </AdminLayout>
  )
}
