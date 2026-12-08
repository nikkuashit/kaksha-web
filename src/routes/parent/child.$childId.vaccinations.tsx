import { createFileRoute } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { ChildSection } from '../../components/parent/ChildSection'
import { ChildVaccinations } from '../../components/parent/ChildVaccinations'

export const Route = createFileRoute('/parent/child/$childId/vaccinations')({
  component: ChildVaccinationsPage,
})

function ChildVaccinationsPage() {
  const { childId } = Route.useParams()
  const { t } = useTranslation('parent')
  return (
    <ChildSection childId={childId} title={t('vaccinations.title')}>
      <ChildVaccinations childId={childId} />
    </ChildSection>
  )
}
