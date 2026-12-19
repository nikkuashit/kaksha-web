/** /platform/business */
import { createFileRoute } from '@tanstack/react-router'
import { BusinessPage } from '../../components/platform/BusinessPage'

export const Route = createFileRoute('/platform/business')({
  component: () => (
    <BusinessPage />
  ),
})
