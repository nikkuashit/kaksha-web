/**
 * Staff Leave Management Page
 * View leave balances, request new leaves, and track request status
 */

import { createFileRoute } from '@tanstack/react-router'
import { useState, useEffect, useCallback } from 'react'
import { StaffLayout } from '../../components/layouts/StaffLayout'
import {
  Plus,
  RefreshCw,
  Calendar,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  CalendarDays,
  X,
  Upload,
  FileText,
  ChevronDown,
  Eye,
  Trash2,
  Send,
} from 'lucide-react'
import { toast } from 'sonner'
import type {
  LeaveBalanceSummary,
  LeaveRequest,
  LeaveRequestDetail,
  LeaveRequestStatus,
  LeaveType,
  LeaveDurationType,
} from '../../types/hr.types'
import { leaveBalanceApi, leaveRequestApi, leaveTypeApi } from '../../services/api/hrApi'

export const Route = createFileRoute('/staff/leave')({
  component: StaffLeaveManager,
})

const STATUS_CONFIG: Record<LeaveRequestStatus, { label: string; color: string; icon: typeof Clock }> = {
  draft: { label: 'Draft', color: 'bg-gray-100 text-gray-700', icon: FileText },
  pending: { label: 'Pending Approval', color: 'bg-yellow-100 text-yellow-700', icon: Clock },
  approved: { label: 'Approved', color: 'bg-green-100 text-green-700', icon: CheckCircle2 },
  rejected: { label: 'Rejected', color: 'bg-red-100 text-red-700', icon: XCircle },
  cancelled: { label: 'Cancelled', color: 'bg-gray-100 text-gray-600', icon: XCircle },
  partially_approved: { label: 'Partially Approved', color: 'bg-blue-100 text-blue-700', icon: AlertCircle },
}

const DURATION_TYPES: { value: LeaveDurationType; label: string }[] = [
  { value: 'full_day', label: 'Full Day' },
  { value: 'first_half', label: 'First Half' },
  { value: 'second_half', label: 'Second Half' },
]

function StaffLeaveManager() {
  // Data state
  const [balanceSummary, setBalanceSummary] = useState<LeaveBalanceSummary | null>(null)
  const [myRequests, setMyRequests] = useState<LeaveRequest[]>([])
  const [leaveTypes, setLeaveTypes] = useState<LeaveType[]>([])
  const [isLoading, setIsLoading] = useState(true)

  // Tab state
  const [activeTab, setActiveTab] = useState<'balances' | 'requests'>('balances')

  // Filters
  const [yearFilter, setYearFilter] = useState(new Date().getFullYear())
  const [statusFilter, setStatusFilter] = useState<LeaveRequestStatus | ''>('')

  // Modal states
  const [isRequestModalOpen, setIsRequestModalOpen] = useState(false)
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false)
  const [selectedRequest, setSelectedRequest] = useState<LeaveRequestDetail | null>(null)
  const [isLoadingDetail, setIsLoadingDetail] = useState(false)

  // Form state
  const [formData, setFormData] = useState<{
    leave_type: string
    start_date: string
    end_date: string
    start_duration_type: LeaveDurationType
    end_duration_type: LeaveDurationType
    reason: string
    contact_during_leave: string
    document: File | null
  }>({
    leave_type: '',
    start_date: '',
    end_date: '',
    start_duration_type: 'full_day',
    end_duration_type: 'full_day',
    reason: '',
    contact_during_leave: '',
    document: null,
  })
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Fetch data
  const fetchData = useCallback(async () => {
    setIsLoading(true)
    try {
      const [summaryData, requestsData, typesData] = await Promise.all([
        leaveBalanceApi.getMySummary(yearFilter),
        leaveRequestApi.getMyRequests({ year: yearFilter, status: statusFilter || undefined }),
        leaveTypeApi.getAll({ is_active: true }),
      ])
      setBalanceSummary(summaryData)
      setMyRequests(requestsData)
      setLeaveTypes(typesData)
    } catch (error) {
      console.error('Failed to fetch data:', error)
      toast.error('Failed to load leave data')
    } finally {
      setIsLoading(false)
    }
  }, [yearFilter, statusFilter])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  // Handlers
  const resetForm = () => {
    setFormData({
      leave_type: '',
      start_date: '',
      end_date: '',
      start_duration_type: 'full_day',
      end_duration_type: 'full_day',
      reason: '',
      contact_during_leave: '',
      document: null,
    })
  }

  const openRequestModal = () => {
    resetForm()
    setIsRequestModalOpen(true)
  }

  const openDetailModal = async (request: LeaveRequest) => {
    setIsDetailModalOpen(true)
    setIsLoadingDetail(true)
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

  const handleCreateRequest = async (submitImmediately = false) => {
    if (!formData.leave_type || !formData.start_date || !formData.end_date || !formData.reason) {
      toast.error('Please fill in all required fields')
      return
    }

    setIsSubmitting(true)
    try {
      const request = await leaveRequestApi.create({
        leave_type: formData.leave_type,
        start_date: formData.start_date,
        end_date: formData.end_date,
        start_duration_type: formData.start_duration_type,
        end_duration_type: formData.end_duration_type,
        reason: formData.reason,
        contact_during_leave: formData.contact_during_leave,
        document: formData.document || undefined,
      })

      if (submitImmediately) {
        await leaveRequestApi.submit(request.id)
        toast.success('Leave request submitted for approval')
      } else {
        toast.success('Leave request saved as draft')
      }

      setIsRequestModalOpen(false)
      fetchData()
    } catch (error) {
      console.error('Failed to create request:', error)
      toast.error('Failed to create leave request')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleSubmitDraft = async (requestId: string) => {
    try {
      await leaveRequestApi.submit(requestId)
      toast.success('Leave request submitted for approval')
      fetchData()
      if (isDetailModalOpen) {
        setIsDetailModalOpen(false)
        setSelectedRequest(null)
      }
    } catch (error) {
      console.error('Failed to submit request:', error)
      toast.error('Failed to submit leave request')
    }
  }

  const handleCancelRequest = async (requestId: string) => {
    try {
      await leaveRequestApi.cancel(requestId)
      toast.success('Leave request cancelled')
      fetchData()
      if (isDetailModalOpen) {
        setIsDetailModalOpen(false)
        setSelectedRequest(null)
      }
    } catch (error) {
      console.error('Failed to cancel request:', error)
      toast.error('Failed to cancel leave request')
    }
  }

  const handleDeleteDraft = async (requestId: string) => {
    try {
      await leaveRequestApi.delete(requestId)
      toast.success('Draft deleted')
      fetchData()
    } catch (error) {
      console.error('Failed to delete draft:', error)
      toast.error('Failed to delete draft')
    }
  }

  // Get leave type info
  const getLeaveTypeInfo = (typeId: string) => {
    return leaveTypes.find(t => t.id === typeId)
  }

  // Calculate estimated days
  const calculateDays = () => {
    if (!formData.start_date || !formData.end_date) {return 0}
    const start = new Date(formData.start_date)
    const end = new Date(formData.end_date)
    if (end < start) {return 0}

    let days = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1

    // Adjust for half days
    if (formData.start_duration_type !== 'full_day') {days -= 0.5}
    if (formData.end_duration_type !== 'full_day' && formData.start_date !== formData.end_date) {days -= 0.5}

    return days
  }

  // Format date
  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })
  }

  // Year options
  const currentYear = new Date().getFullYear()
  const yearOptions = [currentYear - 1, currentYear, currentYear + 1]

  return (
    <StaffLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Leave Management</h1>
            <p className="text-sm text-muted-foreground">
              View your leave balances and manage leave requests
            </p>
          </div>
          <div className="flex gap-3">
            <select
              value={yearFilter}
              onChange={(e) => setYearFilter(parseInt(e.target.value, 10))}
              className="px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
            >
              {yearOptions.map(year => (
                <option key={year} value={year}>{year}</option>
              ))}
            </select>
            <button
              onClick={fetchData}
              disabled={isLoading}
              className="inline-flex items-center gap-2 px-4 py-2 border border-border rounded-lg hover:bg-muted transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <button
              onClick={openRequestModal}
              className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors"
            >
              <Plus className="w-4 h-4" />
              New Request
            </button>
          </div>
        </div>

        {/* Summary Cards */}
        {balanceSummary && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white rounded-lg border border-border p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-emerald-100 rounded-lg">
                  <CalendarDays className="w-5 h-5 text-emerald-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{balanceSummary.total_available}</p>
                  <p className="text-sm text-muted-foreground">Available Days</p>
                </div>
              </div>
            </div>
            <div className="bg-white rounded-lg border border-border p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <CheckCircle2 className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{balanceSummary.total_used}</p>
                  <p className="text-sm text-muted-foreground">Used Days</p>
                </div>
              </div>
            </div>
            <div className="bg-white rounded-lg border border-border p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-yellow-100 rounded-lg">
                  <Clock className="w-5 h-5 text-yellow-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{balanceSummary.total_pending}</p>
                  <p className="text-sm text-muted-foreground">Pending Days</p>
                </div>
              </div>
            </div>
            <div className="bg-white rounded-lg border border-border p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-purple-100 rounded-lg">
                  <Calendar className="w-5 h-5 text-purple-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{balanceSummary.year}</p>
                  <p className="text-sm text-muted-foreground">Year</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="border-b border-border">
          <nav className="flex gap-4">
            <button
              onClick={() => setActiveTab('balances')}
              className={`pb-3 px-1 text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'balances'
                  ? 'border-emerald-600 text-emerald-600'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              <div className="flex items-center gap-2">
                <CalendarDays className="w-4 h-4" />
                Leave Balances
              </div>
            </button>
            <button
              onClick={() => setActiveTab('requests')}
              className={`pb-3 px-1 text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'requests'
                  ? 'border-emerald-600 text-emerald-600'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4" />
                My Requests
              </div>
            </button>
          </nav>
        </div>

        {/* Tab Content */}
        {activeTab === 'balances' ? (
          // Leave Balances
          <div className="bg-white rounded-lg border border-border overflow-hidden">
            {isLoading ? (
              <div className="p-8 text-center">
                <RefreshCw className="w-8 h-8 animate-spin mx-auto text-muted-foreground" />
                <p className="mt-2 text-muted-foreground">Loading balances...</p>
              </div>
            ) : !balanceSummary || balanceSummary.balances.length === 0 ? (
              <div className="p-8 text-center">
                <CalendarDays className="w-12 h-12 mx-auto text-muted-foreground/50" />
                <p className="mt-2 text-muted-foreground">No leave balances found for {yearFilter}</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-muted/50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                        Leave Type
                      </th>
                      <th className="px-4 py-3 text-center text-xs font-medium text-muted-foreground uppercase tracking-wider">
                        Opening
                      </th>
                      <th className="px-4 py-3 text-center text-xs font-medium text-muted-foreground uppercase tracking-wider">
                        Credited
                      </th>
                      <th className="px-4 py-3 text-center text-xs font-medium text-muted-foreground uppercase tracking-wider">
                        Used
                      </th>
                      <th className="px-4 py-3 text-center text-xs font-medium text-muted-foreground uppercase tracking-wider">
                        Pending
                      </th>
                      <th className="px-4 py-3 text-center text-xs font-medium text-muted-foreground uppercase tracking-wider">
                        Available
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {balanceSummary.balances.map((balance) => (
                      <tr key={balance.id} className="hover:bg-muted/30 transition-colors">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <div
                              className="w-3 h-3 rounded-full flex-shrink-0"
                              style={{ backgroundColor: balance.leave_type_color }}
                            />
                            <div>
                              <p className="font-medium">{balance.leave_type_name}</p>
                              <p className="text-xs text-muted-foreground">{balance.leave_type_code}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-center">
                          {balance.opening_balance}
                        </td>
                        <td className="px-4 py-3 text-center text-emerald-600">
                          +{balance.annual_quota + balance.adjustment}
                        </td>
                        <td className="px-4 py-3 text-center text-red-600">
                          -{balance.used}
                        </td>
                        <td className="px-4 py-3 text-center text-yellow-600">
                          {balance.pending > 0 ? `-${balance.pending}` : '0'}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span className={`font-bold ${
                            balance.available_balance > 0 ? 'text-emerald-600' : 'text-red-600'
                          }`}>
                            {balance.available_balance}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : (
          // My Requests
          <div className="space-y-4">
            {/* Filters */}
            <div className="flex gap-4">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as LeaveRequestStatus | '')}
                className="px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              >
                <option value="">All Statuses</option>
                {Object.entries(STATUS_CONFIG).map(([value, config]) => (
                  <option key={value} value={value}>
                    {config.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Requests Table */}
            <div className="bg-white rounded-lg border border-border overflow-hidden">
              {isLoading ? (
                <div className="p-8 text-center">
                  <RefreshCw className="w-8 h-8 animate-spin mx-auto text-muted-foreground" />
                  <p className="mt-2 text-muted-foreground">Loading requests...</p>
                </div>
              ) : myRequests.length === 0 ? (
                <div className="p-8 text-center">
                  <FileText className="w-12 h-12 mx-auto text-muted-foreground/50" />
                  <p className="mt-2 text-muted-foreground">No leave requests found</p>
                  <button
                    onClick={openRequestModal}
                    className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    Create Request
                  </button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-muted/50">
                      <tr>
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
                      {myRequests.map((request) => {
                        const statusConfig = STATUS_CONFIG[request.status]
                        const StatusIcon = statusConfig.icon
                        return (
                          <tr key={request.id} className="hover:bg-muted/30 transition-colors">
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-2">
                                <div
                                  className="w-3 h-3 rounded-full flex-shrink-0"
                                  style={{ backgroundColor: request.leave_type_color }}
                                />
                                <span>{request.leave_type_name}</span>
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
                              <div className="flex items-center justify-end gap-2">
                                <button
                                  onClick={() => openDetailModal(request)}
                                  className="p-1.5 hover:bg-muted rounded transition-colors"
                                  title="View details"
                                >
                                  <Eye className="w-4 h-4" />
                                </button>
                                {request.status === 'draft' && (
                                  <>
                                    <button
                                      onClick={() => handleSubmitDraft(request.id)}
                                      className="p-1.5 hover:bg-emerald-100 text-emerald-600 rounded transition-colors"
                                      title="Submit for approval"
                                    >
                                      <Send className="w-4 h-4" />
                                    </button>
                                    <button
                                      onClick={() => handleDeleteDraft(request.id)}
                                      className="p-1.5 hover:bg-red-100 text-red-600 rounded transition-colors"
                                      title="Delete draft"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </button>
                                  </>
                                )}
                                {request.status === 'pending' && (
                                  <button
                                    onClick={() => handleCancelRequest(request.id)}
                                    className="p-1.5 hover:bg-red-100 text-red-600 rounded transition-colors"
                                    title="Cancel request"
                                  >
                                    <XCircle className="w-4 h-4" />
                                  </button>
                                )}
                              </div>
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
        )}
      </div>

      {/* New Request Modal */}
      {isRequestModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => setIsRequestModalOpen(false)}
          />
          <div className="relative bg-white rounded-lg shadow-lg w-full max-w-xl max-h-[90vh] overflow-y-auto m-4">
            <div className="sticky top-0 bg-white border-b border-border px-6 py-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">New Leave Request</h2>
              <button
                onClick={() => setIsRequestModalOpen(false)}
                className="p-2 hover:bg-muted rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              {/* Leave Type */}
              <div>
                <label className="block text-sm font-medium mb-1">
                  Leave Type <span className="text-destructive">*</span>
                </label>
                <select
                  value={formData.leave_type}
                  onChange={(e) => setFormData({ ...formData, leave_type: e.target.value })}
                  className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                >
                  <option value="">Select leave type</option>
                  {leaveTypes.map((type) => (
                    <option key={type.id} value={type.id}>
                      {type.name} ({type.code})
                    </option>
                  ))}
                </select>
                {formData.leave_type && (
                  <div className="mt-2 text-sm text-muted-foreground">
                    {(() => {
                      const type = getLeaveTypeInfo(formData.leave_type)
                      if (!type) {return null}
                      return (
                        <div className="flex gap-4">
                          {type.is_paid && <span className="text-emerald-600">Paid Leave</span>}
                          {!type.is_paid && <span className="text-orange-600">Unpaid Leave</span>}
                          {type.min_days_notice > 0 && (
                            <span>Min {type.min_days_notice} days notice</span>
                          )}
                          {type.requires_document && (
                            <span className="text-blue-600">Document required</span>
                          )}
                        </div>
                      )
                    })()}
                  </div>
                )}
              </div>

              {/* Dates */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">
                    Start Date <span className="text-destructive">*</span>
                  </label>
                  <input
                    type="date"
                    value={formData.start_date}
                    onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                    min={new Date().toISOString().split('T')[0]}
                    className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">
                    End Date <span className="text-destructive">*</span>
                  </label>
                  <input
                    type="date"
                    value={formData.end_date}
                    onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                    min={formData.start_date || new Date().toISOString().split('T')[0]}
                    className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  />
                </div>
              </div>

              {/* Duration Types */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Start Day Type</label>
                  <select
                    value={formData.start_duration_type}
                    onChange={(e) => setFormData({ ...formData, start_duration_type: e.target.value as LeaveDurationType })}
                    className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  >
                    {DURATION_TYPES.map((type) => (
                      <option key={type.value} value={type.value}>
                        {type.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">End Day Type</label>
                  <select
                    value={formData.end_duration_type}
                    onChange={(e) => setFormData({ ...formData, end_duration_type: e.target.value as LeaveDurationType })}
                    disabled={formData.start_date === formData.end_date}
                    className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 disabled:bg-muted/50"
                  >
                    {DURATION_TYPES.map((type) => (
                      <option key={type.value} value={type.value}>
                        {type.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Estimated Days */}
              {formData.start_date && formData.end_date && (
                <div className="p-3 bg-emerald-50 rounded-lg">
                  <p className="text-sm text-emerald-700">
                    <strong>Estimated Leave Days:</strong> {calculateDays()} day(s)
                  </p>
                </div>
              )}

              {/* Reason */}
              <div>
                <label className="block text-sm font-medium mb-1">
                  Reason <span className="text-destructive">*</span>
                </label>
                <textarea
                  value={formData.reason}
                  onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                  rows={3}
                  placeholder="Please provide a reason for your leave request..."
                  className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 resize-none"
                />
              </div>

              {/* Contact During Leave */}
              <div>
                <label className="block text-sm font-medium mb-1">Contact During Leave</label>
                <input
                  type="text"
                  value={formData.contact_during_leave}
                  onChange={(e) => setFormData({ ...formData, contact_during_leave: e.target.value })}
                  placeholder="Phone number or alternative contact"
                  className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                />
              </div>

              {/* Document Upload */}
              <div>
                <label className="block text-sm font-medium mb-1">
                  Supporting Document
                  {formData.leave_type && getLeaveTypeInfo(formData.leave_type)?.requires_document && (
                    <span className="text-destructive"> *</span>
                  )}
                </label>
                <div className="border-2 border-dashed border-border rounded-lg p-4 text-center">
                  {formData.document ? (
                    <div className="flex items-center justify-center gap-2">
                      <FileText className="w-5 h-5 text-emerald-600" />
                      <span className="text-sm">{formData.document.name}</span>
                      <button
                        onClick={() => setFormData({ ...formData, document: null })}
                        className="p-1 hover:bg-muted rounded"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <label className="cursor-pointer">
                      <input
                        type="file"
                        className="hidden"
                        accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                        onChange={(e) => {
                          const file = e.target.files?.[0]
                          if (file) {setFormData({ ...formData, document: file })}
                        }}
                      />
                      <div className="flex flex-col items-center gap-2">
                        <Upload className="w-8 h-8 text-muted-foreground" />
                        <span className="text-sm text-muted-foreground">
                          Click to upload or drag and drop
                        </span>
                        <span className="text-xs text-muted-foreground">
                          PDF, JPG, PNG, DOC up to 5MB
                        </span>
                      </div>
                    </label>
                  )}
                </div>
              </div>
            </div>
            <div className="sticky bottom-0 bg-white border-t border-border px-6 py-4 flex justify-end gap-3">
              <button
                onClick={() => setIsRequestModalOpen(false)}
                className="px-4 py-2 border border-border rounded-lg hover:bg-muted transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => handleCreateRequest(false)}
                disabled={isSubmitting}
                className="px-4 py-2 border border-border rounded-lg hover:bg-muted transition-colors disabled:opacity-50"
              >
                {isSubmitting ? 'Saving...' : 'Save as Draft'}
              </button>
              <button
                onClick={() => handleCreateRequest(true)}
                disabled={isSubmitting}
                className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
                {isSubmitting ? 'Submitting...' : 'Submit Request'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {isDetailModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => setIsDetailModalOpen(false)}
          />
          <div className="relative bg-white rounded-lg shadow-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto m-4">
            <div className="sticky top-0 bg-white border-b border-border px-6 py-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">Leave Request Details</h2>
              <button
                onClick={() => setIsDetailModalOpen(false)}
                className="p-2 hover:bg-muted rounded-lg transition-colors"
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
                {/* Status Banner */}
                <div className={`p-4 rounded-lg ${STATUS_CONFIG[selectedRequest.status].color}`}>
                  <div className="flex items-center gap-2">
                    {(() => {
                      const StatusIcon = STATUS_CONFIG[selectedRequest.status].icon
                      return <StatusIcon className="w-5 h-5" />
                    })()}
                    <span className="font-medium">{STATUS_CONFIG[selectedRequest.status].label}</span>
                  </div>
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
                      </p>
                    </div>
                  </div>
                  <div className="space-y-3">
                    <div>
                      <p className="text-sm text-muted-foreground">Reason</p>
                      <p className="mt-1">{selectedRequest.reason}</p>
                    </div>
                    {selectedRequest.contact_during_leave && (
                      <div>
                        <p className="text-sm text-muted-foreground">Contact</p>
                        <p className="mt-1">{selectedRequest.contact_during_leave}</p>
                      </div>
                    )}
                    {selectedRequest.document && (
                      <div>
                        <p className="text-sm text-muted-foreground">Document</p>
                        <a
                          href={selectedRequest.document}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-emerald-600 hover:underline mt-1"
                        >
                          <FileText className="w-4 h-4" />
                          View Document
                        </a>
                      </div>
                    )}
                  </div>
                </div>

                {/* Approval Timeline */}
                {selectedRequest.approvals.length > 0 && (
                  <div>
                    <h4 className="font-medium mb-3">Approval Timeline</h4>
                    <div className="space-y-3">
                      {selectedRequest.approvals.map((approval) => (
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
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Actions */}
                {(selectedRequest.status === 'draft' || selectedRequest.status === 'pending') && (
                  <div className="flex gap-3 pt-4 border-t border-border">
                    {selectedRequest.status === 'draft' && (
                      <button
                        onClick={() => handleSubmitDraft(selectedRequest.id)}
                        className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors"
                      >
                        <Send className="w-4 h-4" />
                        Submit for Approval
                      </button>
                    )}
                    <button
                      onClick={() => handleCancelRequest(selectedRequest.id)}
                      className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                    >
                      <XCircle className="w-4 h-4" />
                      {selectedRequest.status === 'draft' ? 'Delete Draft' : 'Cancel Request'}
                    </button>
                  </div>
                )}
              </div>
            ) : null}
          </div>
        </div>
      )}
    </StaffLayout>
  )
}
