import { createFileRoute } from '@tanstack/react-router'
import { AdminLayout } from '../../components/layouts/AdminLayout'
import { LandingPageOrder } from '../../components/admin/LandingPageOrder'

export const Route = createFileRoute('/admin/landing')({
  component: LandingPageManager,
})

function LandingPageManager() {
  return (
    <AdminLayout>
      <LandingPageOrder />
    </AdminLayout>
  )
}

