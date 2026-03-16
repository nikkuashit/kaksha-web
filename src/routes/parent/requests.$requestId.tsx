/**
 * Parent Request Detail Page
 * View details of a specific request (accessed via URL parameter)
 */

import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { ParentLayout } from '../../components/layouts/ParentLayout'
import { RequestDetail } from '../../components/requests'

export const Route = createFileRoute('/parent/requests/$requestId')({
  component: ParentRequestDetail,
})

function ParentRequestDetail() {
  const navigate = useNavigate()
  const { requestId } = Route.useParams()

  const handleBack = () => {
    navigate({ to: '/parent/requests' })
  }

  return (
    <ParentLayout>
      <div className="space-y-6">
        <RequestDetail
          requestId={requestId}
          onBack={handleBack}
          canApprove={false}
          canProcessClearance={false}
          canBypass={false}
        />
      </div>
    </ParentLayout>
  )
}
