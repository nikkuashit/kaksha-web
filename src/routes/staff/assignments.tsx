/**
 * Staff Assignments Page
 * Real homework management for teachers (see HomeworkManager).
 */
import { createFileRoute } from '@tanstack/react-router'
import { StaffLayout } from '../../components/layouts/StaffLayout'
import { HomeworkManager } from '../../components/staff/homework/HomeworkManager'

export const Route = createFileRoute('/staff/assignments')({
  component: StaffAssignments,
})

function StaffAssignments() {
  return (
    <StaffLayout>
      <HomeworkManager />
    </StaffLayout>
  )
}
