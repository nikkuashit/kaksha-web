/**
 * PendingApprovalsWidget - Dashboard widget showing pending leave approvals
 * Quick overview for managers to see requests awaiting their action
 */

import { Calendar, User, Eye, CheckCircle2 } from 'lucide-react'
import { useState } from 'react'
import { usePendingApprovals, formatLeaveDate, useLeaveRequest } from '@/hooks/useLeave'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ApprovalActionModal } from './ApprovalActionModal'

interface PendingApprovalsWidgetProps {
  className?: string
  maxItems?: number
}

export function PendingApprovalsWidget({ className, maxItems = 5 }: PendingApprovalsWidgetProps) {
  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(null)
  const { data: pendingRequests = [], isLoading, refetch } = usePendingApprovals()
  const { data: selectedRequest } = useLeaveRequest(selectedRequestId || '', !!selectedRequestId)

  const displayRequests = pendingRequests.slice(0, maxItems)

  const handleClose = () => {
    setSelectedRequestId(null)
  }

  const handleSuccess = () => {
    refetch()
  }

  return (
    <>
      <Card className={className}>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base">Pending Approvals</CardTitle>
              <CardDescription>Leave requests awaiting your action</CardDescription>
            </div>
            {!isLoading && pendingRequests.length > 0 && (
              <Badge variant="default" className="bg-yellow-100 text-yellow-700 hover:bg-yellow-100">
                {pendingRequests.length}
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="animate-pulse">
                  <div className="h-4 bg-muted rounded w-3/4 mb-2" />
                  <div className="h-3 bg-muted rounded w-1/2" />
                </div>
              ))}
            </div>
          ) : pendingRequests.length === 0 ? (
            <div className="text-center py-8">
              <CheckCircle2 className="w-12 h-12 mx-auto mb-2 text-green-600 opacity-50" />
              <p className="text-sm text-muted-foreground">No pending approvals</p>
              <p className="text-xs text-muted-foreground mt-1">You're all caught up!</p>
            </div>
          ) : (
            <div className="space-y-3">
              {displayRequests.map((request) => (
                <div
                  key={request.id}
                  className="p-3 border border-border rounded-lg hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <div
                          className="w-2 h-2 rounded-full flex-shrink-0"
                          style={{ backgroundColor: request.leave_type_color }}
                        />
                        <p className="font-medium text-sm truncate">
                          {request.employee_name}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                        <User className="w-3 h-3" />
                        <span>{request.employee_code}</span>
                      </div>

                      <div className="flex items-center gap-2 text-xs">
                        <Calendar className="w-3 h-3 text-muted-foreground" />
                        <span className="text-muted-foreground">
                          {formatLeaveDate(request.start_date)}
                          {request.start_date !== request.end_date && (
                            <> - {formatLeaveDate(request.end_date)}</>
                          )}
                        </span>
                        <Badge variant="outline" className="ml-auto">
                          {request.total_days} days
                        </Badge>
                      </div>

                      <p className="text-xs text-muted-foreground mt-1">
                        {request.leave_type_name}
                      </p>
                    </div>

                    <div className="flex flex-col gap-1">
                      <button
                        onClick={() => setSelectedRequestId(request.id)}
                        className="p-1.5 hover:bg-blue-100 text-blue-600 rounded transition-colors"
                        title="View and process"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}

              {pendingRequests.length > maxItems && (
                <button className="w-full py-2 text-sm text-primary hover:bg-muted rounded-lg transition-colors">
                  View all {pendingRequests.length} pending approvals
                </button>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Approval Action Modal */}
      <ApprovalActionModal
        isOpen={!!selectedRequestId && !!selectedRequest}
        onClose={handleClose}
        request={selectedRequest || null}
        onSuccess={handleSuccess}
      />
    </>
  )
}
