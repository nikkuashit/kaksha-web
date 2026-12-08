import { createFileRoute } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { ChildSection } from '../../components/parent/ChildSection'
import { ChildBehaviour } from '../../components/parent/ChildBehaviour'

export const Route = createFileRoute('/parent/child/$childId/behaviour')({
  component: ChildBehaviourPage,
})

function ChildBehaviourPage() {
  const { childId } = Route.useParams()
  const { t } = useTranslation('parent')
  return (
    <ChildSection childId={childId} title={t('behaviour.title')}>
      <ChildBehaviour childId={childId} />
    </ChildSection>
  )
}
