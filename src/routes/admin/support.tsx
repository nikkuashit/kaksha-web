/** /admin/support: a school administrator's requests to Kaksha support. */
import { createFileRoute } from '@tanstack/react-router'
import { AdminLayout } from '../../components/layouts/AdminLayout'
import { SupportPage } from '../../components/support/SupportPage'

export const Route = createFileRoute('/admin/support')({
  component: () => (
    <AdminLayout>
      <SupportPage />
    </AdminLayout>
  ),
})
