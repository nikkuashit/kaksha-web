/** TC and CC register page (see components/compliance/CertificateRegister). */
import { createFileRoute } from '@tanstack/react-router'
import { AdminLayout } from '../../../components/layouts/AdminLayout'
import { CertificateRegister } from '../../../components/compliance/CertificateRegister'

export const Route = createFileRoute('/admin/certificates/register')({
  component: RegisterPage,
})

function RegisterPage() {
  return (
    <AdminLayout>
      <CertificateRegister />
    </AdminLayout>
  )
}
