/** Admin > My profile: name, mobile number and password of the signed-in user. */
import { createFileRoute } from '@tanstack/react-router'
import { AdminLayout } from '../../components/layouts/AdminLayout'
import { MyProfilePage } from '../../components/profile/MyProfilePage'

export const Route = createFileRoute('/admin/profile')({
  component: () => (
    <AdminLayout>
      <MyProfilePage />
    </AdminLayout>
  ),
})
