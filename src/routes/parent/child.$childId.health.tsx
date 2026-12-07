import { createFileRoute } from '@tanstack/react-router'
import { ChildSubPage } from '../../components/parent/ChildSubPage'
import { ParentHealthForm } from '../../components/health/ParentHealthForm'

export const Route = createFileRoute('/parent/child/$childId/health')({
  component: ChildHealth,
})

function ChildHealth() {
  const { childId } = Route.useParams()
  return (
    <ChildSubPage childId={childId} title="Health information" isLoading={false} isError={false} onRetry={() => undefined}>
      <ParentHealthForm childId={childId} />
    </ChildSubPage>
  )
}
