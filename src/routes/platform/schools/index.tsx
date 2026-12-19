/** /platform/schools: the school directory. */
import { createFileRoute } from '@tanstack/react-router'
import { SchoolsPage } from '../../../components/platform/SchoolsPage'

export const Route = createFileRoute('/platform/schools/')({
  component: () => (
    <SchoolsPage />
  ),
})
