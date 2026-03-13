/**
 * Staff Requests Page
 * View and process requests for staff users (clearance processing)
 */

import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { StaffLayout } from '../../components/layouts/StaffLayout'
import { RequestList, RequestDetail, RequestForm } from '../../components/requests'

export const Route = createFileRoute('/staff/requests')({
  component: StaffRequests,
})

type ViewState = 'list' | 'detail' | 'new'

function StaffRequests() {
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
    <StaffLayout>
      <div className="space-y-6">
        {view === 'list' && (
          <RequestList
            onRequestClick={handleRequestClick}
            onNewRequest={handleNewRequest}
            showActions={true}
            title="Requests"
          />
        )}

        {view === 'detail' && selectedRequestId && (
          <RequestDetail
            requestId={selectedRequestId}
            onBack={handleBack}
            canApprove={false}
            canProcessClearance={true} // Staff can process clearances for their department
            canBypass={false}
          />
        )}

        {view === 'new' && (
          <RequestForm onBack={handleBack} onSuccess={handleFormSuccess} />
        )}
      </div>
    </StaffLayout>
  )
}
