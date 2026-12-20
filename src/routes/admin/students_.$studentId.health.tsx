/**
 * Admin: one student's health record, vaccinations and sick bay log.
 * (`students_` keeps this out of the students list route's Outlet.)
 */
import { createFileRoute, Link } from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../contexts/AuthContext'
import { AdminLayout } from '../../components/layouts/AdminLayout'
import { AdminHealthPanel } from '../../components/health/AdminHealthPanel'

export const Route = createFileRoute('/admin/students_/$studentId/health')({
  component: StudentHealthPage,
})

function StudentHealthPage() {
  const { studentId } = Route.useParams()
  const { user } = useAuth()
  const { t } = useTranslation(['nav'])
  return (
    <AdminLayout>
      <div className="space-y-6">
        {user?.role === 'nurse' ? (
          <Link to="/admin/nurse" className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeft className="w-4 h-4" /> {t('nav:wellbeing.nurse.title')}
          </Link>
        ) : (
          <Link to="/admin/students" className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeft className="w-4 h-4" /> Back to students
          </Link>
        )}
        <h1 className="text-2xl font-bold">Student health</h1>
        <AdminHealthPanel studentId={studentId} />
      </div>
    </AdminLayout>
  )
}
