import { createFileRoute } from '@tanstack/react-router'
import { AdminLayout } from '../../components/layouts/AdminLayout'
import { OnboardingPage } from '../../components/admin/onboarding'

export const Route = createFileRoute('/admin/onboarding')({
  component: OnboardingRoute,
})

function OnboardingRoute() {
  return (
    <AdminLayout>
      <OnboardingPage />
    </AdminLayout>
  )
}
