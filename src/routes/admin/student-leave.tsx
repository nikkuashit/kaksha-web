/** School office: every student leave request, with filters and approve / reject. */
import { createFileRoute } from '@tanstack/react-router'
import { AdminLayout } from '../../components/layouts/AdminLayout'
import { LeaveDecisionList } from '../../components/studentLeave/LeaveDecisionList'

export const Route = createFileRoute('/admin/student-leave')({
  component: () => (
    <AdminLayout>
      <LeaveDecisionList mode="admin" />
    </AdminLayout>
  ),
})
