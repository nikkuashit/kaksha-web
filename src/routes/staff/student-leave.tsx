/** Class teacher: approve or reject parents' leave requests for their sections. */
import { createFileRoute } from '@tanstack/react-router'
import { StaffLayout } from '../../components/layouts/StaffLayout'
import { LeaveDecisionList } from '../../components/studentLeave/LeaveDecisionList'

export const Route = createFileRoute('/staff/student-leave')({
  component: () => (
    <StaffLayout>
      <LeaveDecisionList mode="staff" />
    </StaffLayout>
  ),
})
