/**
 * Admin Request Detail Page
 * View details of a specific request with full approval/bypass capabilities
 */

import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { AdminLayout } from '../../components/layouts/AdminLayout'
import { RequestDetail } from '../../components/requests'

export const Route = createFileRoute('/admin/requests/$requestId')({
  component: AdminRequestDetail,
})

function AdminRequestDetail() {
  const navigate = useNavigate()
  const { requestId } = Route.useParams()

  const handleBack = () => {
    navigate({ to: '/admin/requests' })
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        <RequestDetail
          requestId={requestId}
          onBack={handleBack}
          canApprove={true}
          canProcessClearance={true}
          canBypass={true}
        />
      </div>
    </AdminLayout>
  )
}
