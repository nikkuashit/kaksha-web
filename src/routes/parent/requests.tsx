/**
 * Parent Requests Page
 * View and manage requests for parent users
 */

import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { ParentLayout } from '../../components/layouts/ParentLayout'
import { RequestList, RequestDetail, RequestForm } from '../../components/requests'

export const Route = createFileRoute('/parent/requests')({
  component: ParentRequests,
})

type ViewState = 'list' | 'detail' | 'new'

function ParentRequests() {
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
    <ParentLayout>
      <div className="space-y-6">
        {view === 'list' && (
          <RequestList
            onRequestClick={handleRequestClick}
            onNewRequest={handleNewRequest}
            showActions={true}
            title="My Requests"
          />
        )}

        {view === 'detail' && selectedRequestId && (
          <RequestDetail
            requestId={selectedRequestId}
            onBack={handleBack}
            canApprove={false}
            canProcessClearance={false}
            canBypass={false}
          />
        )}

        {view === 'new' && (
          <RequestForm onBack={handleBack} onSuccess={handleFormSuccess} />
        )}
      </div>
    </ParentLayout>
  )
}
