import { createFileRoute } from '@tanstack/react-router'
import { AdminLayout } from '../../components/layouts/AdminLayout'
import { MarqueeManagement } from '../../components/admin/MarqueeManagement'

export const Route = createFileRoute('/admin/marquees')({
  component: MarqueesPage,
})

function MarqueesPage() {
  return (
    <AdminLayout>
      <MarqueeManagement />
    </AdminLayout>
  )
}
