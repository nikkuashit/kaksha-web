/**
 * Admin Requests Page
 * View and manage all requests with full approval/bypass capabilities
 */

import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { AdminLayout } from '../../components/layouts/AdminLayout'
import { RequestList, RequestDetail, RequestForm } from '../../components/requests'

export const Route = createFileRoute('/admin/requests')({
  component: AdminRequests,
})

type ViewState = 'list' | 'detail' | 'new'

function AdminRequests() {
  const navigate = useNavigate()
  const [view, setView] = useState<ViewState>('list')
  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(null)

  const handleRequestClick = (request: { id: string }) => {
    setSelectedRequestId(request.id)
    setView('detail')
  }

  const handleNewRequest = () => {
    setView('new')
  }

  const handleBack = () => {
    setView('list')
    setSelectedRequestId(null)
  }

  const handleFormSuccess = (requestId: string) => {
    setSelectedRequestId(requestId)
    setView('detail')
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        {view === 'list' && (
          <RequestList
            onRequestClick={handleRequestClick}
            onNewRequest={handleNewRequest}
            showActions={true}
            title="All Requests"
          />
        )}

        {view === 'detail' && selectedRequestId && (
          <RequestDetail
            requestId={selectedRequestId}
            onBack={handleBack}
            canApprove={true}
            canProcessClearance={true}
            canBypass={true} // Admin/Principal can bypass workflows
          />
        )}

        {view === 'new' && (
          <RequestForm onBack={handleBack} onSuccess={handleFormSuccess} />
        )}
      </div>
    </AdminLayout>
  )
}
