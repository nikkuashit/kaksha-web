/** /platform/campaigns */
import { createFileRoute } from '@tanstack/react-router'
import { CampaignsPage } from '../../components/platform/CampaignsPage'

export const Route = createFileRoute('/platform/campaigns')({
  component: () => (
    <CampaignsPage />
  ),
})
