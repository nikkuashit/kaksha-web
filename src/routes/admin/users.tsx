import { createFileRoute } from '@tanstack/react-router'
import { AdminLayout } from '../../components/layouts/AdminLayout'
import { Users } from 'lucide-react'

export const Route = createFileRoute('/admin/users')({
  component: UsersManager,
})

function UsersManager() {
  return (
    <AdminLayout>
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">Users</h1>
            <p className="text-muted-foreground">
              Manage admin users and permissions
            </p>
          </div>
        </div>

        <div className="bg-white rounded-lg border border-border p-12 text-center">
          <Users className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-foreground mb-2">Users Management</h2>
          <p className="text-muted-foreground">
            This feature is coming soon. You can manage users via the Django admin panel.
          </p>
          <a
            href="http://localhost:8000/admin/auth/user/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block mt-4 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
          >
            Open Django Admin
          </a>
        </div>
      </div>
    </AdminLayout>
  )
}
