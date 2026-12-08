/** Teacher view of the behaviour log: their own students only (the API scopes it). */
import { createFileRoute } from '@tanstack/react-router'
import { StaffLayout } from '../../components/layouts/StaffLayout'
import { BehaviourLogPage } from '../../components/conduct/BehaviourLogPage'

export const Route = createFileRoute('/staff/behaviour')({
  component: () => (
    <StaffLayout>
      <BehaviourLogPage privileged={false} />
    </StaffLayout>
  ),
})
