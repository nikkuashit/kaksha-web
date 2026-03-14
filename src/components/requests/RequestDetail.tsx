/**
 * Request Detail Component
 *
 * Displays full request details with approvals, clearances, and history.
 */

import { useState, useEffect } from 'react'
import {
  ArrowLeft,
  FileText,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  User,
  Calendar,
  Paperclip,
  MessageSquare,
  History,
  Send,
  X,
  Shield,
  Building2,
  RefreshCw,
} from 'lucide-react'
import { workflowApi } from '../../services/api/workflowApi'
import type {
  Request,
  RequestApproval,
  RequestClearance,
  RequestHistory,
  ApprovalActionPayload,
  ClearanceActionPayload,
} from '../../types/workflow.types'
import { ClearanceProgress } from './ClearanceProgress'
import { ApprovalProgress } from './ApprovalProgress'

interface RequestDetailProps {
  requestId: string
  onBack?: () => void
  canApprove?: boolean
  canProcessClearance?: boolean
  canBypass?: boolean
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

function formatDate(dateString: string | null): string {
  if (!dateString) return '-'
  return new Date(dateString).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function formatDateShort(dateString: string | null): string {
  if (!dateString) return '-'
  return new Date(dateString).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export function RequestDetail({
  requestId,
  onBack,
  canApprove = false,
  canProcessClearance = false,
  canBypass = false,
}: RequestDetailProps) {
  const [request, setRequest] = useState<Request | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<'details' | 'approvals' | 'clearances' | 'history'>(
    'details'
  )
  const [actionLoading, setActionLoading] = useState(false)
  const [showActionModal, setShowActionModal] = useState<{
    type: 'approve' | 'reject' | 'clearance_grant' | 'clearance_deny' | 'bypass' | 'cancel' | 'submit'
    title: string
  } | null>(null)
  const [actionComment, setActionComment] = useState('')

  const fetchRequest = async () => {
    try {
      setLoading(true)
      setError(null)
      const data = await workflowApi.getRequest(requestId)
      setRequest(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load request')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchRequest()
  }, [requestId])

  const handleAction = async () => {
    if (!showActionModal || !request) return

    try {
      setActionLoading(true)

      switch (showActionModal.type) {
        case 'submit':
          await workflowApi.submitRequest(request.id)
          break
        case 'approve':
          await workflowApi.approveRequest(request.id, {
            action: 'approve',
            comments: actionComment || undefined,
          })
          break
        case 'reject':
          await workflowApi.approveRequest(request.id, {
            action: 'reject',
            comments: actionComment,
          })
          break
        case 'clearance_grant':
          await workflowApi.processClearance(request.id, {
            action: 'grant',
            comments: actionComment || undefined,
          })
          break
        case 'clearance_deny':
          await workflowApi.processClearance(request.id, {
            action: 'deny',
            comments: actionComment,
          })
          break
        case 'bypass':
          await workflowApi.bypassRequest(request.id, {
            reason: actionComment,
          })
          break
        case 'cancel':
          await workflowApi.cancelRequest(request.id)
          break
      }

      setShowActionModal(null)
      setActionComment('')
      await fetchRequest()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action failed')
    } finally {
      setActionLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="bg-white rounded-lg border border-border p-8">
        <div className="flex items-center justify-center">
          <div className="animate-spin w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full" />
          <span className="ml-3 text-muted-foreground">Loading request...</span>
        </div>
      </div>
    )
  }

  if (error || !request) {
    return (
      <div className="bg-white rounded-lg border border-border p-8">
        <div className="text-center">
          <AlertCircle className="w-12 h-12 mx-auto mb-3 text-red-500" />
          <p className="text-red-500 mb-2">{error || 'Request not found'}</p>
          <button onClick={onBack} className="text-sm text-blue-600 hover:text-blue-700">
            Go back
          </button>
        </div>
      </div>
    )
  }

  const statusConfig = STATUS_CONFIG[request.status] || STATUS_CONFIG.draft
  const StatusIcon = statusConfig.icon

  const canSubmit = request.status === 'draft'
  const canCancel = ['draft', 'submitted', 'pending_clearance', 'pending_approval'].includes(
    request.status
  )
  const showApprovalActions =
    canApprove && request.status === 'pending_approval' && request.current_approval_step
  const showClearanceActions =
    canProcessClearance && request.status === 'pending_clearance' && request.current_clearance_step
  const showBypassAction =
    canBypass &&
    ['submitted', 'pending_clearance', 'pending_approval'].includes(request.status) &&
    !request.is_bypassed

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-lg border border-border">
        <div className="px-6 py-4 border-b border-border">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              {onBack && (
                <button
                  onClick={onBack}
                  className="p-2 text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition-colors"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
              )}
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-sm font-mono text-muted-foreground">
                    {request.request_number}
                  </span>
                  <span
                    className={`px-2 py-0.5 text-xs font-medium rounded ${statusConfig.bg} ${statusConfig.color}`}
                  >
                    {request.status_display}
                  </span>
                  {request.is_bypassed && (
                    <span className="px-2 py-0.5 text-xs font-medium rounded bg-purple-100 text-purple-700">
                      Bypassed
                    </span>
                  )}
                </div>
                <h1 className="text-xl font-semibold text-foreground">{request.title}</h1>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => fetchRequest()}
                className="p-2 text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition-colors"
                title="Refresh"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        {(canSubmit || showApprovalActions || showClearanceActions || showBypassAction || canCancel) && (
          <div className="px-6 py-3 border-b border-border bg-muted/30 flex items-center gap-2 flex-wrap">
            {canSubmit && (
              <button
                onClick={() => setShowActionModal({ type: 'submit', title: 'Submit Request' })}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                <Send className="w-4 h-4" />
                Submit Request
              </button>
            )}
            {showApprovalActions && (
              <>
                <button
                  onClick={() => setShowActionModal({ type: 'approve', title: 'Approve Request' })}
                  className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Approve
                </button>
                <button
                  onClick={() => setShowActionModal({ type: 'reject', title: 'Reject Request' })}
                  className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                >
                  <XCircle className="w-4 h-4" />
                  Reject
                </button>
              </>
            )}
            {showClearanceActions && (
              <>
                <button
                  onClick={() =>
                    setShowActionModal({ type: 'clearance_grant', title: 'Grant Clearance' })
                  }
                  className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Grant Clearance
                </button>
                <button
                  onClick={() =>
                    setShowActionModal({ type: 'clearance_deny', title: 'Deny Clearance' })
                  }
                  className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                >
                  <XCircle className="w-4 h-4" />
                  Deny Clearance
                </button>
              </>
            )}
            {showBypassAction && (
              <button
                onClick={() => setShowActionModal({ type: 'bypass', title: 'Bypass Workflow' })}
                className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
              >
                <Shield className="w-4 h-4" />
                Bypass
              </button>
            )}
            {canCancel && (
              <button
                onClick={() => setShowActionModal({ type: 'cancel', title: 'Cancel Request' })}
                className="flex items-center gap-2 px-4 py-2 text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition-colors ml-auto"
              >
                <X className="w-4 h-4" />
                Cancel
              </button>
            )}
          </div>
        )}

        {/* Tabs */}
        <div className="px-6 border-b border-border">
          <div className="flex items-center gap-1">
            {(['details', 'approvals', 'clearances', 'history'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors capitalize ${
                  activeTab === tab
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-muted-foreground hover:text-foreground'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {/* Tab Content */}
        <div className="p-6">
          {activeTab === 'details' && (
            <div className="space-y-6">
              {/* Request Info */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Request Type</p>
                  <p className="font-medium text-foreground">{request.request_type_name}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Priority</p>
                  <p className="font-medium text-foreground capitalize">{request.priority}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Created</p>
                  <p className="font-medium text-foreground">
                    {formatDateShort(request.created_at)}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Last Updated</p>
                  <p className="font-medium text-foreground">
                    {formatDateShort(request.updated_at)}
                  </p>
                </div>
              </div>

              {/* Student Info */}
              {request.student_names && (
                <div className="p-4 bg-muted/50 rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <User className="w-4 h-4 text-muted-foreground" />
                    <span className="text-sm font-medium text-foreground">
                      {request.students && request.students.length > 1 ? 'Students' : 'Student'}
                    </span>
                  </div>
                  <p className="text-foreground">{request.student_names}</p>
                </div>
              )}

              {/* Description */}
              {request.description && (
                <div>
                  <h3 className="text-sm font-medium text-foreground mb-2">Description</h3>
                  <p className="text-muted-foreground whitespace-pre-wrap">{request.description}</p>
                </div>
              )}

              {/* Form Data */}
              {request.form_data && Object.keys(request.form_data).length > 0 && (
                <div>
                  <h3 className="text-sm font-medium text-foreground mb-2">Form Details</h3>
                  <div className="bg-muted/50 rounded-lg p-4 space-y-2">
                    {Object.entries(request.form_data).map(([key, value]) => (
                      <div key={key} className="flex items-start gap-2">
                        <span className="text-sm text-muted-foreground capitalize">
                          {key.replace(/_/g, ' ')}:
                        </span>
                        <span className="text-sm text-foreground">
                          {typeof value === 'object' ? JSON.stringify(value) : String(value)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Attachments */}
              {request.attachments && request.attachments.length > 0 && (
                <div>
                  <h3 className="text-sm font-medium text-foreground mb-2 flex items-center gap-2">
                    <Paperclip className="w-4 h-4" />
                    Attachments ({request.attachments.length})
                  </h3>
                  <div className="space-y-2">
                    {request.attachments.map((attachment) => (
                      <a
                        key={attachment.id}
                        href={attachment.file}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 p-3 bg-muted/50 rounded-lg hover:bg-muted transition-colors"
                      >
                        <FileText className="w-4 h-4 text-muted-foreground" />
                        <span className="text-sm text-foreground">{attachment.file_name}</span>
                        <span className="text-xs text-muted-foreground ml-auto">
                          {attachment.file_type}
                        </span>
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'approvals' && (
            <ApprovalProgress
              approvals={request.approvals || []}
              currentStep={request.current_approval_step}
              status={request.status}
            />
          )}

          {activeTab === 'clearances' && (
            <ClearanceProgress
              clearances={request.clearances || []}
              currentStep={request.current_clearance_step}
              status={request.status}
            />
          )}

          {activeTab === 'history' && (
            <div className="space-y-4">
              {request.history && request.history.length > 0 ? (
                request.history.map((entry, index) => (
                  <div
                    key={entry.id}
                    className={`flex gap-4 ${index !== request.history!.length - 1 ? 'pb-4 border-b border-border' : ''}`}
                  >
                    <div className="w-2 h-2 mt-2 rounded-full bg-blue-500 shrink-0" />
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-sm font-medium text-foreground">
                          {entry.action_display}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {formatDate(entry.created_at)}
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        by {entry.performed_by_name}
                        {entry.role_name && ` (${entry.role_name})`}
                      </p>
                      {entry.comments && (
                        <p className="text-sm text-foreground mt-1 p-2 bg-muted/50 rounded">
                          {entry.comments}
                        </p>
                      )}
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-8">
                  <History className="w-12 h-12 mx-auto mb-3 text-muted-foreground/30" />
                  <p className="text-muted-foreground">No history available</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Action Modal */}
      {showActionModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md mx-4">
            <div className="px-6 py-4 border-b border-border flex items-center justify-between">
              <h3 className="font-semibold text-foreground">{showActionModal.title}</h3>
              <button
                onClick={() => {
                  setShowActionModal(null)
                  setActionComment('')
                }}
                className="p-1 text-muted-foreground hover:text-foreground rounded"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6">
              <label className="block text-sm font-medium text-foreground mb-2">
                {showActionModal.type === 'reject' || showActionModal.type === 'clearance_deny'
                  ? 'Reason (required)'
                  : showActionModal.type === 'bypass'
                    ? 'Bypass Reason (required)'
                    : 'Comments (optional)'}
              </label>
              <textarea
                value={actionComment}
                onChange={(e) => setActionComment(e.target.value)}
                rows={4}
                className="w-full px-3 py-2 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                placeholder={
                  showActionModal.type === 'reject' || showActionModal.type === 'clearance_deny'
                    ? 'Please provide a reason for rejection...'
                    : showActionModal.type === 'bypass'
                      ? 'Please provide a reason for bypassing the workflow...'
                      : 'Add any comments...'
                }
              />
            </div>
            <div className="px-6 py-4 border-t border-border flex items-center justify-end gap-2">
              <button
                onClick={() => {
                  setShowActionModal(null)
                  setActionComment('')
                }}
                className="px-4 py-2 text-sm text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition-colors"
                disabled={actionLoading}
              >
                Cancel
              </button>
              <button
                onClick={handleAction}
                disabled={
                  actionLoading ||
                  ((showActionModal.type === 'reject' ||
                    showActionModal.type === 'clearance_deny' ||
                    showActionModal.type === 'bypass') &&
                    !actionComment.trim())
                }
                className={`px-4 py-2 text-sm text-white rounded-lg transition-colors disabled:opacity-50 ${
                  showActionModal.type === 'reject' ||
                  showActionModal.type === 'clearance_deny' ||
                  showActionModal.type === 'cancel'
                    ? 'bg-red-600 hover:bg-red-700'
                    : showActionModal.type === 'bypass'
                      ? 'bg-purple-600 hover:bg-purple-700'
                      : 'bg-blue-600 hover:bg-blue-700'
                }`}
              >
                {actionLoading ? 'Processing...' : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default RequestDetail
