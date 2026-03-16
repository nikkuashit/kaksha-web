/**
 * Staff Request Detail Page
 * View details of a specific request (accessed via URL parameter)
 */

import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { StaffLayout } from '../../components/layouts/StaffLayout'
import { RequestDetail } from '../../components/requests'

export const Route = createFileRoute('/staff/requests/$requestId')({
  component: StaffRequestDetail,
})

function StaffRequestDetail() {
  const navigate = useNavigate()
  const { requestId } = Route.useParams()

  const handleBack = () => {
    navigate({ to: '/staff/requests' })
  }

  return (
    <StaffLayout>
      <div className="space-y-6">
        <RequestDetail
          requestId={requestId}
          onBack={handleBack}
          canApprove={false}
          canProcessClearance={true}
          canBypass={false}
        />
      </div>
    </StaffLayout>
  )
}
