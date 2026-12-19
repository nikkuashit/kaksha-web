/** /admin/help: help articles written by Kaksha support. */
import { createFileRoute } from '@tanstack/react-router'
import { AdminLayout } from '../../components/layouts/AdminLayout'
import { HelpPage } from '../../components/support/HelpPage'

export const Route = createFileRoute('/admin/help')({
  component: () => (
    <AdminLayout>
      <HelpPage />
    </AdminLayout>
  ),
})
