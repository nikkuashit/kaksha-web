/** /platform/invoices/ */
import { createFileRoute } from '@tanstack/react-router'
import { InvoicesPage } from '../../../components/platform/InvoicesPage'

export const Route = createFileRoute('/platform/invoices/')({
  component: () => (
    <InvoicesPage />
  ),
})
