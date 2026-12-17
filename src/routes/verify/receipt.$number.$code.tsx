/** /verify/receipt/<number>/<code>: public receipt check, opened by the QR code on a fee receipt. */
import { createFileRoute } from '@tanstack/react-router'
import { ReceiptVerifyPage } from '../../components/receipts/ReceiptVerifyPage'

export const Route = createFileRoute('/verify/receipt/$number/$code')({
  component: ReceiptVerifyRoute,
})

function ReceiptVerifyRoute() {
  const { number, code } = Route.useParams()
  return <ReceiptVerifyPage number={number} code={code} />
}
