/**
 * Platform Admin - Pricing. super_admin edits; anyone else who lands here sees it read-only.
 */
import { createFileRoute } from '@tanstack/react-router'
import { AdminLayout } from '../../components/layouts/AdminLayout'
import { PricingAdminPage } from '../../components/pricing/PricingAdminPage'
import { useAuth } from '../../contexts/AuthContext'

export const Route = createFileRoute('/admin/pricing')({
  component: PricingRoute,
})

function PricingRoute() {
  const { user } = useAuth()
  return (
    <AdminLayout>
      <PricingAdminPage readOnly={user?.role !== 'super_admin'} />
    </AdminLayout>
  )
}
