import { createFileRoute } from '@tanstack/react-router'
import { AdminLayout } from '../../components/layouts/AdminLayout'
import { SliderManagement } from '../../components/admin/SliderManagement'

export const Route = createFileRoute('/admin/sliders')({
  component: SlidersPage,
})

function SlidersPage() {
  return (
    <AdminLayout>
      <SliderManagement />
    </AdminLayout>
  )
}
