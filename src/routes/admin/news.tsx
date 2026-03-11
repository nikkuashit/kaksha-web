import { createFileRoute } from '@tanstack/react-router'
import { AdminLayout } from '../../components/layouts/AdminLayout'
import { NewsManagement } from '../../components/admin/NewsManagement'

export const Route = createFileRoute('/admin/news')({
  component: NewsPage,
})

function NewsPage() {
  return (
    <AdminLayout>
      <NewsManagement />
    </AdminLayout>
  )
}
