/** Parent: apply for a child's leave and follow the request. */
import { createFileRoute } from '@tanstack/react-router'
import { ParentLayout } from '../../components/layouts/ParentLayout'
import { ParentLeavePage } from '../../components/studentLeave/ParentLeavePage'

export const Route = createFileRoute('/parent/leave')({
  validateSearch: (search: Record<string, unknown>): { child?: string } => ({
    child: typeof search.child === 'string' && search.child ? search.child : undefined,
  }),
  component: ParentLeave,
})

function ParentLeave() {
  const { child } = Route.useSearch()
  return (
    <ParentLayout>
      <ParentLeavePage initialChildId={child} />
    </ParentLayout>
  )
}
