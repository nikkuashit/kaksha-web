/**
 * /admin layout route
 * Mounts the admin shell (sidebar, header, session check) once so it persists
 * across navigation between admin pages instead of remounting on every click.
 */

import { createFileRoute, Outlet } from '@tanstack/react-router'
import { AdminLayout } from '../components/layouts/AdminLayout'

export const Route = createFileRoute('/admin')({
  component: AdminRoot,
})

function AdminRoot() {
  return (
    <AdminLayout>
      <Outlet />
    </AdminLayout>
  )
}
