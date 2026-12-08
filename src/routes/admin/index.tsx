import { createFileRoute } from '@tanstack/react-router'
import { AdminLayout } from '../../components/layouts/AdminLayout'
import { PrincipalTodayView } from '../../components/admin/today/PrincipalTodayView'
import { OnboardingCard } from '../../components/admin/onboarding/OnboardingCard'
import { usePrincipalToday } from '../../hooks/usePrincipalToday'

export const Route = createFileRoute('/admin/')({
  component: AdminDashboard,
})

function AdminDashboard() {
  const query = usePrincipalToday()
  return (
    <AdminLayout>
      <OnboardingCard />
      <PrincipalTodayView
        data={query.data}
        isLoading={query.isLoading}
        isError={query.isError}
        onRetry={() => {
          void query.refetch()
        }}
      />
    </AdminLayout>
  )
}
