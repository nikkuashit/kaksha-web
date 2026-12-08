/** Nurse desk: to-do list (overdue immunisations, parents to inform) and student lookup. */
import { createFileRoute } from '@tanstack/react-router'
import { AdminLayout } from '../../components/layouts/AdminLayout'
import { NurseDesk } from '../../components/health/NurseDesk'

export const Route = createFileRoute('/admin/nurse')({
  component: () => (
    <AdminLayout>
      <NurseDesk />
    </AdminLayout>
  ),
})
