/** /platform/pricing: the owner sets the base price, module prices and notification plans. */
import { createFileRoute } from '@tanstack/react-router'
import { PricingAdminPage } from '../../components/pricing/PricingAdminPage'

export const Route = createFileRoute('/platform/pricing')({
  component: () => (
    <PricingAdminPage readOnly={false} />
  ),
})
