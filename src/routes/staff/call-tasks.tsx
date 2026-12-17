/** Call tasks for teachers and other staff: the parents they were asked to phone. */
import { createFileRoute } from '@tanstack/react-router'
import { StaffLayout } from '../../components/layouts/StaffLayout'
import { CallTasksPanel } from '../../components/hub/CallTasksPanel'

export const Route = createFileRoute('/staff/call-tasks')({
  component: StaffCallTasks,
})

function StaffCallTasks() {
  return (
    <StaffLayout>
      <div className="max-w-3xl mx-auto">
        <CallTasksPanel />
      </div>
    </StaffLayout>
  )
}
