/** Call tasks for office staff (school admin, clerk, accountant): follow-up calls to parents. */
import { createFileRoute } from '@tanstack/react-router'
import { AdminLayout } from '../../components/layouts/AdminLayout'
import { CallTasksPanel } from '../../components/hub/CallTasksPanel'
import { useAuth } from '../../contexts/AuthContext'

export const Route = createFileRoute('/admin/call-tasks')({
  component: AdminCallTasks,
})

function AdminCallTasks() {
  const { user, readOnly } = useAuth()
  return (
    <AdminLayout width="narrow">
      <CallTasksPanel canReassign={user?.role === 'school_admin' && !readOnly} />
    </AdminLayout>
  )
}
