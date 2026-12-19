/** /platform/invoices/ */
import { createFileRoute } from '@tanstack/react-router'
import { PlatformLayout } from '../../../components/layouts/PlatformLayout'
import { InvoicesPage } from '../../../components/platform/InvoicesPage'

export const Route = createFileRoute('/platform/invoices/')({
  component: () => (
    <PlatformLayout>
      <InvoicesPage />
    </PlatformLayout>
  ),
})
