/** UDISE+-style enrolment export page (see components/compliance/UdiseExport). */
import { createFileRoute } from '@tanstack/react-router'
import { AdminLayout } from '../../../components/layouts/AdminLayout'
import { UdiseExport } from '../../../components/compliance/UdiseExport'

export const Route = createFileRoute('/admin/certificates/udise')({
  component: UdisePage,
})

function UdisePage() {
  return (
    <AdminLayout>
      <UdiseExport />
    </AdminLayout>
  )
}
