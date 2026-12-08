/** Admin / counsellor: school-wide behaviour and counselling log. */
import { createFileRoute } from '@tanstack/react-router'
import { AdminLayout } from '../../components/layouts/AdminLayout'
import { BehaviourLogPage } from '../../components/conduct/BehaviourLogPage'

export const Route = createFileRoute('/admin/behaviour')({
  component: () => (
    <AdminLayout>
      <BehaviourLogPage privileged />
    </AdminLayout>
  ),
})
