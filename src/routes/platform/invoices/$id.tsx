/** /platform/invoices/<id>: one invoice. */
import { createFileRoute } from '@tanstack/react-router'
import { InvoicePage } from '../../../components/platform/InvoicePage'

export const Route = createFileRoute('/platform/invoices/$id')({
  component: InvoiceRoute,
})

function InvoiceRoute() {
  const { id } = Route.useParams()
  return (
    <InvoicePage id={id} />
  )
}
