import { createFileRoute } from '@tanstack/react-router'
import { AdminLayout } from '../../components/layouts/AdminLayout'
import { PrincipalTodayView } from '../../components/admin/today/PrincipalTodayView'
import { usePrincipalToday } from '../../hooks/usePrincipalToday'

export const Route = createFileRoute('/admin/')({
  component: AdminDashboard,
})

function AdminDashboard() {
  const query = usePrincipalToday()
  return (
    <AdminLayout>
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
